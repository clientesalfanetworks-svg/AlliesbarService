#!/bin/bash

source .env


echo "🚀 Iniciando migración de clientes..."

# Obtener lista de clientes activos
CLIENT_DATA=$(D:\\usr\\programs\\mariadb\\bin\\mariadb -u${DB_ROOT_USER} -p${DB_ROOT_PASSWORD} -D${DB_NAME} -e "
SELECT id, url_db FROM Client WHERE db_status = 'ACTIVE' AND url_db IS NOT NULL;
" --batch --skip-column-names)

if [ -z "$CLIENT_DATA" ]; then
    echo "❌ No se encontraron clientes activos"
    exit 1
fi

SUCCESS_COUNT=0
FAILED_COUNT=0

# Procesar cada cliente
while IFS=$'\t' read -r CLIENT_ID URL_DB; do
    echo "📦 Migrando cliente ID: $CLIENT_ID"
    
    # Crear archivo .env temporal
    TEMP_ENV=".env.migration.$CLIENT_ID.tmp"
    echo "DATABASE_CLIENT_URL=\"$URL_DB\"" > $TEMP_ENV
    
    # Ejecutar migración
    if DATABASE_CLIENT_URL="$URL_DB" npx prisma db push --schema=./prisma/client/schema.client.prisma --accept-data-loss; then
        echo "✅ Cliente $CLIENT_ID migrado exitosamente"
        ((SUCCESS_COUNT++))
    else
        echo "❌ Error al migrar cliente $CLIENT_ID"
        ((FAILED_COUNT++))
    fi
    
    # Limpiar archivo temporal
    rm -f $TEMP_ENV
    
done <<< "$CLIENT_DATA"

echo "📊 Resumen:"
echo "   ✅ Exitosos: $SUCCESS_COUNT"
echo "   ❌ Fallidos: $FAILED_COUNT"
echo "🏁 Migración completada"