#!/bin/bash

source .env

# Extraer DB_NAME de DATABASE_URL si no está definido explícitamente
if [ -z "$DB_NAME" ]; then
    DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')
    echo "📊 Usando base de datos: $DB_NAME (extraído de DATABASE_URL)"
else
    echo "📊 Usando base de datos: $DB_NAME (de variable DB_NAME)"
fi

echo "🚀 Iniciando migración automática con preservación de datos..."

# Obtener lista de clientes activos
CLIENT_DATA=$(/usr/bin/mariadb -u${DB_ROOT_USER} -p${DB_ROOT_PASSWORD} ${DB_NAME} -e "SELECT id, url_db FROM Client WHERE db_status = 'ACTIVE' AND url_db IS NOT NULL;" --batch --skip-column-names)

if [ -z "$CLIENT_DATA" ]; then
    echo "❌ No se encontraron clientes activos"
    exit 1
fi

SUCCESS_COUNT=0
FAILED_COUNT=0
BACKUP_DIR="./db_backups/$(date +%Y%m%d_%H%M%S)"

# Crear directorio para backups
mkdir -p $BACKUP_DIR

# Procesar cada cliente
while IFS=$'\t' read -r CLIENT_ID URL_DB; do
    echo "🔍 Analizando cliente ID: $CLIENT_ID"
    
    # Extraer información de conexión del URL de la base de datos
    DB_USER=$(echo $URL_DB | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
    DB_PASS=$(echo $URL_DB | sed -n 's/.*:\/\/[^:]*:\([^@]*\).*/\1/p')
    DB_HOST=$(echo $URL_DB | sed -n 's/.*@\([^:]*\).*/\1/p')
    DB_PORT=$(echo $URL_DB | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
    DB_NAME=$(echo $URL_DB | sed -n 's/.*\/\([^?]*\).*/\1/p')
    
    echo "📊 Base de datos: $DB_NAME en $DB_HOST"
    
    # Crear archivo .env temporal para prisma
    TEMP_ENV=".env.migration.$CLIENT_ID.tmp"
    echo "DATABASE_CLIENT_URL=\"$URL_DB\"" > $TEMP_ENV
    
    # Crear backup completo de la base de datos antes de migrar
    echo "💾 Creando backup completo de la base de datos..."
    BACKUP_FILE="$BACKUP_DIR/client_${CLIENT_ID}_${DB_NAME}_backup.sql"
    if /usr/bin/mysqldump -u$DB_USER -p$DB_PASS -h$DB_HOST -P$DB_PORT $DB_NAME > $BACKUP_FILE; then
        echo "✅ Backup completo creado exitosamente en $BACKUP_FILE"
    else
        echo "❌ Error al crear backup. Saltando cliente $CLIENT_ID"
        ((FAILED_COUNT++))
        rm -f $TEMP_ENV
        continue
    fi
    
    # Verificar cambios del esquema antes de migrar
    echo "🔄 Verificando cambios en el esquema..."
    if DATABASE_CLIENT_URL="$URL_DB" npx prisma migrate diff \
        --from-schema-datamodel=./prisma/client/schema.client.prisma \
        --to-schema-datasource=./prisma/client/schema.client.prisma \
        --script > migration_preview.sql; then
        
        # Detectar tablas y columnas que se eliminarán
        AFFECTED_TABLES=()
        AFFECTED_COLUMNS=()
        
        # Buscar tablas que se eliminarán - CORREGIDO
        DROP_TABLES=$(grep -E "^DROP TABLE" migration_preview.sql | sed -E 's/DROP TABLE `([^`]*)`.*/\1/g')
        for table in $DROP_TABLES; do
            AFFECTED_TABLES+=($table)
        done
        
        # Buscar columnas que se eliminarán - CORREGIDO
        DROP_COLUMNS=$(grep -E "DROP COLUMN" migration_preview.sql | sed -E 's/.*DROP COLUMN `([^`]*)`.*/\1/g')
        for column in $DROP_COLUMNS; do
            # Obtener tabla asociada a la columna - CORREGIDO
            table=$(grep -E "DROP COLUMN \`$column\`" migration_preview.sql | sed -E 's/ALTER TABLE `([^`]*)`.*/\1/g')
            AFFECTED_COLUMNS+=("$table:$column")
        done
        
        if [ ${#AFFECTED_TABLES[@]} -gt 0 ] || [ ${#AFFECTED_COLUMNS[@]} -gt 0 ]; then
            echo "⚠️ Se detectaron cambios que causarán pérdida de datos:"
            
            # Mostrar tablas afectadas
            if [ ${#AFFECTED_TABLES[@]} -gt 0 ]; then
                echo "  📋 Tablas que se eliminarán:"
                for table in "${AFFECTED_TABLES[@]}"; do
                    echo "    - $table"
                done
            fi
            
            # Mostrar columnas afectadas
            if [ ${#AFFECTED_COLUMNS[@]} -gt 0 ]; then
                echo "  🔍 Columnas que se eliminarán:"
                for column_info in "${AFFECTED_COLUMNS[@]}"; do
                    table=$(echo $column_info | cut -d':' -f1)
                    column=$(echo $column_info | cut -d':' -f2)
                    echo "    - $table.$column"
                done
            fi
            
            echo "📤 Extrayendo datos que se perderían..."
            DATA_DIR="$BACKUP_DIR/client_${CLIENT_ID}_data"
            mkdir -p $DATA_DIR
            
            # Extraer datos de tablas que se eliminarán
            for table in "${AFFECTED_TABLES[@]}"; do
                echo "  📥 Extrayendo datos de tabla: $table"
                /usr/bin/mariadb-dump -u$DB_USER -p$DB_PASS -h$DB_HOST -P$DB_PORT $DB_NAME $table > "$DATA_DIR/${table}_data.sql"
            done
            
            # Extraer datos de columnas específicas que se eliminarán
            for column_info in "${AFFECTED_COLUMNS[@]}"; do
                table=$(echo $column_info | cut -d':' -f1)
                column=$(echo $column_info | cut -d':' -f2)
                echo "  📥 Extrayendo datos de columna: $table.$column"
                
                # Crear archivo CSV con los datos de la columna
                /usr/bin/mariadb -u$DB_USER -p$DB_PASS -h$DB_HOST -P$DB_PORT $DB_NAME \
                    -e "SELECT id, \`$column\` FROM \`$table\` WHERE \`$column\` IS NOT NULL" \
                    --batch -N | sed 's/\t/,/g' > "$DATA_DIR/${table}_${column}_data.csv"
            done
            
            # Ejecutar migración automáticamente
            echo "🚀 Ejecutando migración..."
            if DATABASE_CLIENT_URL="$URL_DB" npx prisma db push \
                --schema=./prisma/client/schema.client.prisma --accept-data-loss; then
                echo "✅ Cliente $CLIENT_ID migrado exitosamente"
                
                # Restaurar datos después de la migración si hay campos afectados
                if [ -d "$DATA_DIR" ] && [ -n "$(ls -A $DATA_DIR)" ]; then
                    echo "🔄 Restaurando datos en el nuevo esquema..."
                    
                    # Restaurar datos de columnas afectadas si existe un campo equivalente o alternativo
                    # Por ejemplo, para WebAuthnCredential:
                    if [ -f "$DATA_DIR/WebAuthnCredential_credentialId_data.csv" ]; then
                        echo "  🔄 Restaurando datos de WebAuthnCredential.credentialId a WebAuthnCredential.publicKey"
                        while IFS=, read -r id credentialId; do
                            # Solo actualizar si la columna tiene un valor diferente a publicKey
                            /usr/bin/mariadb -u$DB_USER -p$DB_PASS -h$DB_HOST -P$DB_PORT $DB_NAME \
                                -e "UPDATE WebAuthnCredential SET publicKey = '$credentialId' WHERE id = $id AND publicKey != '$credentialId'"
                        done < "$DATA_DIR/WebAuthnCredential_credentialId_data.csv"
                    fi
                    
                    echo "✅ Datos restaurados donde fue posible"
                fi

                # ---> NUEVO: Si no existe ninguna configuración, crear una por defecto
                CONFIG_COUNT=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e 'SELECT COUNT(*) FROM `Configuration`;') || CONFIG_COUNT=0
                if [ -z "$CONFIG_COUNT" ] || [ "$CONFIG_COUNT" -eq 0 ]; then
                  echo "⚙️ No se encontraron configuraciones. Creando configuración por defecto..."
                  # Buscar un usuario para asignar id_user (usar el primer usuario existente)
                  USER_ID=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e 'SELECT id FROM `User` ORDER BY id LIMIT 1;')
                  if [ -z "$USER_ID" ]; then
                    echo "⚠️ No se encontró usuario para asignar id_user; se usará NULL"
                    /usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -e "INSERT INTO \`Configuration\` (beverage_tax, stock, name_label, message_sale, id_user) VALUES ('18%', 100, 'Standard label', 'Thank you for your purchase', NULL);"
                  else
                    /usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -e "INSERT INTO \`Configuration\` (beverage_tax, stock, name_label, message_sale, id_user) VALUES ('18%', 100, 'Standard label', 'Thank you for your purchase', $USER_ID);"
                  fi
                  echo "✅ Configuración por defecto creada."
                else
                  echo "ℹ️ Ya existe(n) $CONFIG_COUNT configuración(es); no se crea ninguna por defecto."
                fi
                # <--- FIN NUEVO

                ((SUCCESS_COUNT++))
            else
                echo "❌ Error al migrar cliente $CLIENT_ID"
                ((FAILED_COUNT++))
                
                echo "🔄 Restaurando base de datos desde backup..."
                /usr/bin/mariadb -u$DB_USER -p$DB_PASS -h$DB_HOST -P$DB_PORT $DB_NAME < $BACKUP_FILE
                echo "✅ Base de datos restaurada desde backup"
            fi
        else
            echo "✅ No hay cambios que causen pérdida de datos"
            
            # Si no hay cambios peligrosos, ejecutar migración normal
            echo "🚀 Ejecutando migración segura..."
            if DATABASE_CLIENT_URL="$URL_DB" npx prisma db push \
                --schema=./prisma/client/schema.client.prisma; then
                echo "✅ Cliente $CLIENT_ID migrado exitosamente"

                # ---> NUEVO: Si no existe ninguna configuración, crear una por defecto
                CONFIG_COUNT=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e 'SELECT COUNT(*) FROM `Configuration`;') || CONFIG_COUNT=0
                if [ -z "$CONFIG_COUNT" ] || [ "$CONFIG_COUNT" -eq 0 ]; then
                  echo "⚙️ No se encontraron configuraciones. Creando configuración por defecto..."
                  USER_ID=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e 'SELECT id FROM `User` ORDER BY id LIMIT 1;')
                  if [ -z "$USER_ID" ]; then
                    echo "⚠️ No se encontró usuario para asignar id_user; se usará NULL"
                    /usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -e "INSERT INTO \`Configuration\` (beverage_tax, stock, name_label, message_sale, id_user) VALUES ('18%', 100, 'Standard label', 'Thank you for your purchase', NULL);"
                  else
                    /usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -e "INSERT INTO \`Configuration\` (beverage_tax, stock, name_label, message_sale, id_user) VALUES ('18%', 100, 'Standard label', 'Thank you for your purchase', $USER_ID);"
                  fi
                  echo "✅ Configuración por defecto creada."
                else
                  echo "ℹ️ Ya existe(n) $CONFIG_COUNT configuración(es); no se crea ninguna por defecto."
                fi
                # <--- FIN NUEVO

                ((SUCCESS_COUNT++))
            else
                echo "❌ Error al migrar cliente $CLIENT_ID"
                ((FAILED_COUNT++))
            fi
        fi
    else
        echo "❌ Error al analizar el esquema para cliente $CLIENT_ID"
        ((FAILED_COUNT++))
    fi
    
    # Limpiar archivos temporales
    rm -f $TEMP_ENV migration_preview.sql
    
done <<< "$CLIENT_DATA"

echo "📊 Resumen de migración automática:"
echo "   ✅ Exitosos: $SUCCESS_COUNT"
echo "   ❌ Fallidos: $FAILED_COUNT"
echo "💾 Backups guardados en: $BACKUP_DIR"
echo "🏁 Proceso de migración completado"