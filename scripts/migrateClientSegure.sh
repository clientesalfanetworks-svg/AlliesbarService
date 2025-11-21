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

# Verificar y crear usuario System default si no existe
ensure_system_default_user() {
  echo "🔍 Verificando si existe usuario 'Sytem default' en la tabla Super..."
  
  # Verificar si existe el usuario
  USER_EXISTS=$(/usr/bin/mariadb -u${DB_ROOT_USER} -p${DB_ROOT_PASSWORD} ${DB_NAME} -sN -e "SELECT COUNT(*) FROM Super WHERE username='Sytem default';" 2>/dev/null || echo "0")
  
  if [ "$USER_EXISTS" = "0" ] || [ -z "$USER_EXISTS" ]; then
    echo "⚙️ Creando usuario 'Sytem default' con password hasheada..."
    
    # Generar hash de la contraseña usando bcrypt (similar a cómo lo hace el servicio)
    # Usamos Node.js con bcrypt para mantener consistencia con el servicio
    PASSWORD="root1234"
    HASHED_PASSWORD=$(node -e "const bcrypt = require('bcrypt'); bcrypt.hash('$PASSWORD', 10).then(hash => { console.log(hash); process.exit(0); });" 2>/dev/null)
    
    # Si falla el hash (por ejemplo, si bcrypt no está instalado), intentar con npx
    if [ -z "$HASHED_PASSWORD" ]; then
      echo "🔄 Usando npx para generar hash bcrypt..."
      HASHED_PASSWORD=$(npx -p bcrypt -c "console.log(require('bcrypt').hashSync('$PASSWORD', 10))" 2>/dev/null)
    fi
    
    # Si todavía falla, usar contraseña sin hash pero loguear advertencia
    if [ -z "$HASHED_PASSWORD" ]; then
      echo "⚠️ No se pudo generar hash. Usando contraseña sin encriptar (inseguro)."
      HASHED_PASSWORD="$PASSWORD"
    else
      echo "✅ Hash bcrypt generado correctamente"
    fi
    
    # Escapar caracteres especiales en el hash para SQL
    ESCAPED_HASH=$(echo "$HASHED_PASSWORD" | sed "s/'/\\\\'/g")
    
    # Usar el formato completo del INSERT según la estructura de la tabla
    echo "🔑 Insertando con todos los campos requeridos y contraseña hasheada"
    /usr/bin/mariadb -u${DB_ROOT_USER} -p${DB_ROOT_PASSWORD} ${DB_NAME} -e "
      INSERT INTO Super (
        name, 
        username, 
        password, 
        code_country, 
        whatsapp_personal, 
        email_personal, 
        byometric_key, 
        whatsapp_attention_client, 
        email_contact, 
        cretedAt, 
        updatedAt, 
        last_otp_request_at, 
        otp_request_count, 
        password_reset_expires, 
        password_reset_otp
      ) VALUES (
        'Sytem default',
        'Sytem default',
        '$ESCAPED_HASH',
        '',
        '',
        '',
        '',
        '',
        '',
        CURRENT_TIMESTAMP(3),
        CURRENT_TIMESTAMP(3),
        NULL,
        0,
        NULL,
        NULL
      );" 2>/dev/null
    
    # Verificar si se creó correctamente
    USER_EXISTS_NOW=$(/usr/bin/mariadb -u${DB_ROOT_USER} -p${DB_ROOT_PASSWORD} ${DB_NAME} -sN -e "SELECT COUNT(*) FROM Super WHERE username='Sytem default';" 2>/dev/null || echo "0")
    if [ "$USER_EXISTS_NOW" != "0" ]; then
      echo "✅ Usuario 'Sytem default' creado exitosamente con contraseña hasheada"
    else
      echo "⚠️ Falló la creación con hash. Intentando con contraseña sin encriptar..."
      
      /usr/bin/mariadb -u${DB_ROOT_USER} -p${DB_ROOT_PASSWORD} ${DB_NAME} -e "
        INSERT INTO Super (
          name, username, password, code_country, whatsapp_personal, 
          email_personal, byometric_key, whatsapp_attention_client, 
          email_contact, cretedAt, updatedAt, last_otp_request_at, 
          otp_request_count, password_reset_expires, password_reset_otp
        ) VALUES (
          'Sytem default', 'Sytem default', '$PASSWORD', 
          '', '', '', '', '', '', 
          CURRENT_TIMESTAMP(3), CURRENT_TIMESTAMP(3), NULL, 
          0, NULL, NULL
        );" 2>/dev/null
      
      USER_EXISTS_RETRY=$(/usr/bin/mariadb -u${DB_ROOT_USER} -p${DB_ROOT_PASSWORD} ${DB_NAME} -sN -e "SELECT COUNT(*) FROM Super WHERE username='Sytem default';" 2>/dev/null || echo "0")
      if [ "$USER_EXISTS_RETRY" != "0" ]; then
        echo "✅ Usuario 'Sytem default' creado exitosamente (sin hash)"
      else
        echo "❌ No se pudo crear el usuario 'Sytem default'. Continuando de todas formas..."
      fi
    fi
  else
    echo "✅ Usuario 'Sytem default' ya existe en la tabla Super."
  fi
}

# Función genérica para crear roles
create_role_if_not_exists() {
  local DB_USER=$1
  local DB_PASS=$2
  local DB_HOST=$3
  local DB_PORT=$4
  local DB_NAME=$5
  local CLIENT_ID=$6
  local ROLE_NAME=$7
  local ROLE_DESC=$8
  local ROLE_SCOPE=$9
  local RESOURCE=${10}
  local ACTIONS=${11}
  
  echo "🔍 Verificando si existe rol '$ROLE_NAME' en cliente $CLIENT_ID..."
  
  # Verificar si existe el rol
  ROLE_EXISTS=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e "SELECT COUNT(*) FROM Role WHERE name='$ROLE_NAME';" 2>/dev/null || echo "0")
  
  if [ "$ROLE_EXISTS" = "0" ] || [ -z "$ROLE_EXISTS" ]; then
    echo "⚙️ Creando rol '$ROLE_NAME'..."
    
    # Construir la condición SQL para las acciones
    ACTION_CONDITION=""
    if [ -n "$ACTIONS" ]; then
      ACTION_CONDITION="AND action IN ($ACTIONS)"
    fi
    
    # Obtener permisos según el recurso y acciones
    PERMISSIONS=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e "SELECT id FROM Permission WHERE resource='$RESOURCE' $ACTION_CONDITION AND isActive=1;" 2>/dev/null)
    
    if [ -z "$PERMISSIONS" ]; then
      echo "⚠️ No se encontraron permisos para '$RESOURCE'. El rol se creará sin permisos."
      /usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -e "
        INSERT INTO Role (name, description, scope, createdAt, updatedAt) 
        VALUES ('$ROLE_NAME', '$ROLE_DESC', '$ROLE_SCOPE', NOW(3), NOW(3));" 2>/dev/null
      
      if [ $? -eq 0 ]; then
        echo "✅ Rol '$ROLE_NAME' creado exitosamente (sin permisos)"
      else
        echo "❌ Error al crear rol '$ROLE_NAME'"
      fi
    else
      # Crear el rol primero
      /usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -e "
        INSERT INTO Role (name, description, scope, createdAt, updatedAt) 
        VALUES ('$ROLE_NAME', '$ROLE_DESC', '$ROLE_SCOPE', NOW(3), NOW(3));" 2>/dev/null
      
      if [ $? -ne 0 ]; then
        echo "❌ Error al crear rol '$ROLE_NAME'"
        return 1
      fi
      
      # Obtener el ID del rol recién creado
      ROLE_ID=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e "SELECT id FROM Role WHERE name='$ROLE_NAME' LIMIT 1;" 2>/dev/null)
      
      if [ -n "$ROLE_ID" ]; then
        echo "✅ Rol '$ROLE_NAME' creado con ID: $ROLE_ID"
        echo "🔗 Asignando permisos al rol..."
        
        # Asignar cada permiso al rol
        PERMISSION_COUNT=0
        for PERMISSION_ID in $PERMISSIONS; do
          /usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -e "
            INSERT INTO RolePermission (roleId, permissionId, grantedAt, grantedBy) 
            VALUES ($ROLE_ID, $PERMISSION_ID, NOW(3), 1);" 2>/dev/null
          
          if [ $? -eq 0 ]; then
            ((PERMISSION_COUNT++))
          fi
        done
        
        echo "✅ Asignados $PERMISSION_COUNT permisos al rol '$ROLE_NAME'"
      else
        echo "❌ No se pudo obtener el ID del rol creado"
      fi
    fi
  else
    echo "✅ Rol '$ROLE_NAME' ya existe en cliente $CLIENT_ID"
  fi
}

# Función para asegurar que existan todos los roles necesarios
ensure_all_roles() {
  local DB_USER=$1
  local DB_PASS=$2
  local DB_HOST=$3
  local DB_PORT=$4
  local DB_NAME=$5
  local CLIENT_ID=$6
  
  echo "🎭 Verificando y creando todos los roles necesarios para cliente $CLIENT_ID..."
  
  # Rol de Punto de Venta (Point Sale)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "point_sale" \
    "Role for point of sale users" \
    "STATION" \
    "point-sale" \
    "'create', 'read', 'update', 'delete'"
  
  # Rol de Inventario (Inventory Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "inventory_manager" \
    "Inventory management role" \
    "STATION" \
    "inventory" \
    "'create', 'read', 'delete', 'courtesy', 'broken', 'checkout'"
  
  # Rol de Botellas (Bottle Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "bottle_manager" \
    "Role for bottle management" \
    "GLOBAL" \
    "bottle" \
    "'create', 'read', 'update', 'delete', 'synchronize'"
  
  # Rol de Usuarios (User Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "user_manager" \
    "User management role" \
    "GLOBAL" \
    "user" \
    "'create', 'read', 'update', 'delete'"
  
  # Rol de Estaciones (Station Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "outlets_manager" \
    "Outlets management role" \
    "REGIONAL" \
    "station" \
    "'create', 'read', 'update', 'delete'"
  
  # Rol de Eventos (Event Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "event_manager" \
    "Event management role" \
    "REGIONAL" \
    "event" \
    "'create', 'read', 'update', 'delete'"
  
  # Rol de Clientes (Customer Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "customer_manager" \
    "Customer management role" \
    "GLOBAL" \
    "customer" \
    "'create'"
  
  # Rol de Bebidas (Drink Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "drink_manager" \
    "drinks management role" \
    "GLOBAL" \
    "drink" \
    "'create', 'read', 'update', 'delete'"
  
  # Rol de Configuración (Configuration Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "config_manager" \
    "Configuration management role" \
    "GLOBAL" \
    "configuration" \
    "'create', 'read', 'update', 'delete'"
  
  # Rol de Proveedores (Supplier Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "supplier_manager" \
    "Supplier management role" \
    "GLOBAL" \
    "supplier" \
    "'create', 'read', 'update', 'delete'"
  
  # Rol de Menú de Cócteles (Cocktail Menu Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "cocktail_manager" \
    "Cocktail management role" \
    "GLOBAL" \
    "cocktail-menu" \
    "'create', 'read', 'update'"
  
  # Rol de Insumos (Supplies Manager)
  create_role_if_not_exists "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID" \
    "supplies_manager" \
    "Supplies management role" \
    "STATION" \
    "supplies" \
    "'create', 'read', 'update', 'delete'"
  
  echo "✅ Verificación de roles completada para cliente $CLIENT_ID"
}

# Función para asegurar que exista un proveedor genérico
ensure_generic_supplier() {
  local DB_USER=$1
  local DB_PASS=$2
  local DB_HOST=$3
  local DB_PORT=$4
  local DB_NAME=$5
  local CLIENT_ID=$6
  
  echo "🔍 Verificando si existe proveedor genérico en cliente $CLIENT_ID..."
  
  # Verificar si existe el proveedor
  SUPPLIER_EXISTS=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e "SELECT COUNT(*) FROM Suppliers WHERE name='Generic Supplier';" 2>/dev/null || echo "0")
  
  if [ "$SUPPLIER_EXISTS" = "0" ] || [ -z "$SUPPLIER_EXISTS" ]; then
    echo "⚙️ Creando proveedor genérico..."
    
    # Obtener el primer usuario disponible para asignar como creador
    USER_ID=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e 'SELECT id FROM `User` ORDER BY id LIMIT 1;' 2>/dev/null)
    
    if [ -z "$USER_ID" ]; then
      echo "⚠️ No se encontró usuario para asignar id_user al proveedor; se usará 1 por defecto"
      USER_ID=1
    fi
    
    # Crear el proveedor genérico con todos los campos requeridos
    /usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -e "
      INSERT INTO Suppliers (
        name, 
        person_contact, 
        phone, 
        email, 
        address, 
        city, 
        country, 
        rfc_nif, 
        id_user, 
        createdAt, 
        updatedAt
      ) VALUES (
        'Generic Supplier',
        'Contact Person',
        '+1234567890',
        'contact@genericsupplier.com',
        'Main Street 123',
        'City',
        'Country',
        'RFC000000XXX',
        $USER_ID,
        NOW(3),
        NOW(3)
      );" 2>/dev/null
    
    # Verificar si se creó correctamente
    SUPPLIER_EXISTS_NOW=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e "SELECT COUNT(*) FROM Suppliers WHERE name='Generic Supplier';" 2>/dev/null || echo "0")
    
    if [ "$SUPPLIER_EXISTS_NOW" != "0" ]; then
      SUPPLIER_ID=$(/usr/bin/mariadb -u"$DB_USER" -p"$DB_PASS" -h"$DB_HOST" -P"$DB_PORT" "$DB_NAME" -sN -e "SELECT id FROM Suppliers WHERE name='Generic Supplier' LIMIT 1;" 2>/dev/null)
      echo "✅ Proveedor genérico creado exitosamente con ID: $SUPPLIER_ID"
    else
      echo "❌ No se pudo crear el proveedor genérico"
    fi
  else
    echo "✅ Proveedor genérico ya existe en cliente $CLIENT_ID"
  fi
}

# Ejecutar verificación de usuario antes de continuar
ensure_system_default_user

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
        
        # Buscar tablas que se eliminarán
        DROP_TABLES=$(grep -E "^DROP TABLE" migration_preview.sql | sed -E 's/DROP TABLE `([^`]*)`.*/\1/g')
        for table in $DROP_TABLES; do
            AFFECTED_TABLES+=($table)
        done
        
        # Buscar columnas que se eliminarán
        DROP_COLUMNS=$(grep -E "DROP COLUMN" migration_preview.sql | sed -E 's/.*DROP COLUMN `([^`]*)`.*/\1/g')
        for column in $DROP_COLUMNS; do
            # Obtener tabla asociada a la columna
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
                    if [ -f "$DATA_DIR/WebAuthnCredential_credentialId_data.csv" ]; then
                        echo "  🔄 Restaurando datos de WebAuthnCredential.credentialId a WebAuthnCredential.publicKey"
                        while IFS=, read -r id credentialId; do
                            /usr/bin/mariadb -u$DB_USER -p$DB_PASS -h$DB_HOST -P$DB_PORT $DB_NAME \
                                -e "UPDATE WebAuthnCredential SET publicKey = '$credentialId' WHERE id = $id AND publicKey != '$credentialId'"
                        done < "$DATA_DIR/WebAuthnCredential_credentialId_data.csv"
                    fi
                    
                    echo "✅ Datos restaurados donde fue posible"
                fi

                # Verificar y crear configuración si no existe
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

                # Verificar y crear proveedor genérico si no existe
                ensure_generic_supplier "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID"

                # Verificar y crear todos los roles necesarios
                ensure_all_roles "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID"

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
                 --schema=./prisma/client/schema.client.prisma --accept-data-loss; then
                echo "✅ Cliente $CLIENT_ID migrado exitosamente"

                # Verificar y crear configuración si no existe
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

                # Verificar y crear proveedor genérico si no existe
                ensure_generic_supplier "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID"

                # Verificar y crear todos los roles necesarios
                ensure_all_roles "$DB_USER" "$DB_PASS" "$DB_HOST" "$DB_PORT" "$DB_NAME" "$CLIENT_ID"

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