# 🍸 AlliesBar Service — Backend API

![NestJS](https://img.shields.io/badge/NestJS-11.x-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6.9-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0+-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-6.x-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20.x+-339933?style=for-the-badge&logo=node.js&logoColor=white)

Sistema backend multi-tenant para la gestión de bares, inventario de botellas, punto de venta, eventos y suscripciones. Construido con **NestJS 11**, **Prisma ORM**, **MySQL/MariaDB** y arquitectura multi-tenant (una base de datos por cliente).

---

## Tabla de contenidos

1. [Requisitos técnicos](#requisitos-técnicos)
2. [Variables de entorno](#variables-de-entorno)
3. [Instalación y puesta en marcha](#instalación-y-puesta-en-marcha)
4. [Base de datos y migraciones](#base-de-datos-y-migraciones)
5. [Arquitectura multi-tenant](#arquitectura-multi-tenant)
6. [Integraciones externas](#integraciones-externas)
7. [Colas de trabajo (Bull / Redis)](#colas-de-trabajo-bull--redis)
8. [Cron jobs y procesos automatizados](#cron-jobs-y-procesos-automatizados)
9. [Webhooks](#webhooks)
10. [Autenticación y autorización](#autenticación-y-autorización)
11. [Documentación de la API (Swagger)](#documentación-de-la-api-swagger)
12. [Scripts útiles](#scripts-útiles)
13. [Estructura del proyecto](#estructura-del-proyecto)
14. [Tests](#tests)

---

## Requisitos técnicos

| Dependencia       | Versión mínima recomendada | Notas                                      |
| ----------------- | -------------------------- | ------------------------------------------ |
| ![Node.js](https://img.shields.io/badge/Node.js-339933?logo=node.js&logoColor=white) **Node.js**       | >= 20.x                   | Testeado en v24.x. Target: ES2023          |
| ![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=white) **npm**           | >= 10.x                   |                                            |
| ![MySQL](https://img.shields.io/badge/MySQL-4479A1?logo=mysql&logoColor=white) **MySQL/MariaDB** | >= 8.0 / 10.6             | Motor de BD principal y tenants            |
| ![Redis](https://img.shields.io/badge/Redis-DC382D?logo=redis&logoColor=white) **Redis**         | >= 6.x                    | Requerido para colas Bull                  |
| ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) **TypeScript**    | ~5.7                      | Incluido como devDependency                |
| ![NestJS](https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white) **NestJS CLI**    | ~11.x                     | Incluido como devDependency                |
| ![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white) **Prisma CLI**    | ~6.9                      | Incluido como devDependency                |

> **Python no es necesario** para este proyecto.

---

## Variables de entorno

Crear un archivo `.env` en la raíz del proyecto basándose en `.env.example`. Todas las variables necesarias:

### Base de datos

| Variable               | Requerida | Ejemplo                                                  | Descripción                                        |
| ---------------------- | --------- | -------------------------------------------------------- | -------------------------------------------------- |
| `DATABASE_URL`         | ✅        | `mysql://user:password@localhost:3306/alliesbar_main`    | Conexión a la BD principal (super admins, clientes) |
| `DATABASE_CLIENT_URL`  | ❌        | `mysql://user:password@localhost:3306/tenant_db`         | Solo para scripts de migración de tenants          |
| `DB_HOST`              | ✅        | `localhost`                                              | Host del servidor MySQL                            |
| `DB_ROOT_USER`         | ✅        | `root`                                                   | Usuario MySQL con permisos para CREATE DATABASE    |
| `DB_ROOT_PASSWORD`     | ✅        | `root_password`                                          | Contraseña del usuario root de MySQL               |

### Autenticación

| Variable          | Requerida | Ejemplo / Default          | Descripción                              |
| ----------------- | --------- | -------------------------- | ---------------------------------------- |
| `JWT_SECRET`      | ✅        | `mi-clave-secreta-segura`  | Clave para firmar tokens JWT (default: `alliesbar-secret-key`) |
| `OTP_EXPIRY_TIME` | ❌        | `5`                        | Minutos de validez del código OTP (default: 5) |

### Stripe (Pagos)

| Variable                | Requerida | Descripción                                                   |
| ----------------------- | --------- | ------------------------------------------------------------- |
| `STRIPE_SECRET_KEY`     | ✅        | Clave secreta de la API de Stripe                             |
| `STRIPE_WEBHOOK_SECRET` | ✅        | Secreto para verificar firmas de webhooks de Stripe           |

### Email (SMTP)

| Variable         | Requerida | Ejemplo              | Descripción                                    |
| ---------------- | --------- | -------------------- | ---------------------------------------------- |
| `EMAIL_HOST`     | ✅        | `smtp.gmail.com`     | Host del servidor SMTP                         |
| `EMAIL_PORT`     | ❌        | `587`                | Puerto SMTP (default: 587 con STARTTLS)        |
| `EMAIL_USER`     | ✅        | `noreply@alliesbar.com` | Cuenta de correo remitente                  |
| `EMAIL_PASSWORD` | ✅        | `app-password-aqui`  | Contraseña o App Password del correo           |

### Aplicación

| Variable       | Requerida | Ejemplo / Default           | Descripción                                    |
| -------------- | --------- | --------------------------- | ---------------------------------------------- |
| `FRONTEND_URL` | ✅        | `https://alliesbar.com`     | URL del frontend (redirecciones Stripe, emails) |
| `IMAGES_PATH`  | ❌        | `~/images`                  | Ruta en disco para almacenamiento de imágenes (default: `~/images`) |
| `DOMAIN_NAME`  | ❌        | `allies-bar.com`            | Dominio para WebAuthn/biometría (default: `allies-bar.com`) |

---

## Instalación y puesta en marcha

### 1. Clonar el repositorio

```bash
git clone <url-del-repositorio>
cd AlliesBarService
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

```bash
cp .env.example .env
# Editar .env con los valores reales
```

### 4. Asegurarse de que MySQL/MariaDB esté corriendo

```bash
# Verificar que el servicio está activo
sudo systemctl status mysql   # o mariadb
```

### 5. Crear la base de datos principal

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS alliesbar_main;"
```

### 6. Ejecutar migraciones de la BD principal

```bash
npx prisma migrate deploy --schema=./prisma/main/schema.prisma
```

### 7. Generar clientes Prisma

```bash
# Cliente principal
npx prisma generate --schema=./prisma/main/schema.prisma

# Cliente tenant (se genera en node_modules/.prisma/client-tenant)
npx prisma generate --schema=./prisma/client/schema.client.prisma
```

### 8. Asegurarse de que Redis esté corriendo

```bash
# Verificar que Redis está activo (requerido para colas Bull)
redis-cli ping   # Debe responder PONG
```

### 9. Crear directorios de imágenes

```bash
mkdir -p ~/images/bottles ~/images/broken ~/images/clients ~/images/cocktails
mkdir -p uploads/qrcodes
```

### 10. Iniciar el servidor

```bash
# Desarrollo (watch mode)
npm run start:dev

# Producción
npm run build
npm run start:prod
```

El servidor se inicia en **http://localhost:3000**.

---

## Base de datos y migraciones

### Schemas Prisma

El proyecto usa **dos schemas Prisma** independientes:

| Schema | Ruta | Variable de conexión | Contenido |
| ------ | ---- | -------------------- | --------- |
| **Main** | `prisma/main/schema.prisma` | `DATABASE_URL` | Super admins, Clientes, Catálogo de botellas, Notificaciones, PQR, Roles |
| **Client (Tenant)** | `prisma/client/schema.client.prisma` | `DATABASE_CLIENT_URL` | Usuarios, Inventario, Estaciones, Ventas, Eventos, Punto de venta, etc. |

### Comandos de migración

```bash
# Crear nueva migración en la BD principal
npx prisma migrate dev --schema=./prisma/main/schema.prisma --name <nombre>

# Aplicar migraciones pendientes (producción)
npx prisma migrate deploy --schema=./prisma/main/schema.prisma

# Sincronizar schema del tenant (push sin migraciones)
DATABASE_CLIENT_URL="mysql://user:pass@host:3306/tenant_db" \
  npx prisma db push --schema=./prisma/client/schema.client.prisma

# Regenerar clientes Prisma después de cambios
npx prisma generate --schema=./prisma/main/schema.prisma
npx prisma generate --schema=./prisma/client/schema.client.prisma
```

### Scripts de migración masiva de tenants

| Script | Descripción |
| ------ | ----------- |
| `scripts/migrateClient.sh` | Migración simple: ejecuta `prisma db push` en todas las BD de clientes activos |
| `scripts/migrateClientSegure.sh` | Migración segura: crea backups antes de migrar, detecta pérdida de datos, restaura en caso de fallo, crea roles/permisos/proveedores/configuración por defecto |

```bash
# Ejecutar migración segura (recomendado)
chmod +x scripts/migrateClientSegure.sh
./scripts/migrateClientSegure.sh
```

> ⚠️ Estos scripts leen las variables `DB_ROOT_USER`, `DB_ROOT_PASSWORD` y `DATABASE_URL` del archivo `.env`.

---

## Arquitectura multi-tenant

El sistema implementa una arquitectura **database-per-tenant**:

1. **BD Principal** (`DATABASE_URL`): Almacena la información global — super admins, registro de clientes, catálogo maestro de botellas, notificaciones globales.
2. **BD por Cliente**: Cada cliente (bar/negocio) recibe su propia base de datos MySQL con usuario dedicado. La URL de conexión se guarda en el campo `url_db` de la tabla `Client`.
3. **Resolución de tenant**: Un middleware (`src/middleware/`) extrae el `client_id` del header de la petición y conecta dinámicamente a la BD del tenant.
4. **Creación automática**: Al registrar un nuevo cliente desde el API, `DatabaseService` (`src/database/database.service.ts`) crea automáticamente la BD MySQL, ejecuta `prisma db push` y siembra datos iniciales (admin, roles, permisos, proveedor genérico, configuración).

---

## Integraciones externas

### 1. 💳 Stripe — Pagos y suscripciones

![Stripe](https://img.shields.io/badge/Stripe-008CDD?style=flat&logo=stripe&logoColor=white)

| Elemento | Detalle |
| -------- | ------- |
| **Paquete** | `stripe` v19.x |
| **Configuración** | `src/payments/payments.service.ts` |
| **Endpoints** | `POST /payments/create-checkout-session`, `GET /payments/confirm`, `DELETE /payments/cancel`, `POST /payments/reactivate` |
| **Webhook** | `POST /payments/webhook` (ver sección Webhooks) |
| **Planes** | Monthly ($250/30 días), Yearly ($2,850/365 días — 5% descuento) |
| **Vars de entorno** | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `FRONTEND_URL` |

### 2. 📧 SMTP — Correo electrónico transaccional

![Nodemailer](https://img.shields.io/badge/Nodemailer-0F9DCE?style=flat&logo=minutemailer&logoColor=white)

| Elemento | Detalle |
| -------- | ------- |
| **Paquete** | `@nestjs-modules/mailer` + `nodemailer` |
| **Configuración** | `src/mail/mail.module.ts` |
| **Tipos de email** | OTP de verificación, Bienvenida a nuevo cliente, Licencia expirada, Pago fallido, Pago exitoso, Suscripción cancelada, Suscripción reactivada |
| **Templates** | HTML inline en los servicios dentro de `src/mail/service/` |
| **Vars de entorno** | `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD` |

### 3. 🤖 AWS Lambda — Chatbot

![AWS Lambda](https://img.shields.io/badge/AWS_Lambda-FF9900?style=flat&logo=awslambda&logoColor=white)

| Elemento | Detalle |
| -------- | ------- |
| **Paquete** | `@nestjs/axios` |
| **Configuración** | `src/chat-bot/chat-bot.service.ts` |
| **Endpoint externo** | `https://0colqhoft9.execute-api.us-east-1.amazonaws.com/chatbot` (hardcoded) |
| **Timeout** | 10 segundos |
| **Autenticación** | JWT requerido — envía `client_id` al chatbot |

### 4. 🔐 WebAuthn — Autenticación biométrica

![WebAuthn](https://img.shields.io/badge/WebAuthn-3DDC84?style=flat&logo=webauthn&logoColor=white)

| Elemento | Detalle |
| -------- | ------- |
| **Configuración** | `src/web-authn-credential/service/webathn.service.ts` |
| **Var de entorno** | `DOMAIN_NAME` (default: `allies-bar.com`) |

---

## Colas de trabajo (Bull / Redis)

![Bull](https://img.shields.io/badge/Bull-DC382D?style=flat&logo=redis&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?style=flat&logo=redis&logoColor=white)

El proyecto usa **Bull** con **Redis** (`localhost:6379`, configurado en `src/app.module.ts`) para procesamiento en background.

| Cola | Módulo | Procesador | Descripción |
| ---- | ------ | ---------- | ----------- |
| `bottle-import` | `src/bottle/` | `BottleImportProcessor` | Importación masiva de botellas desde CSV |
| `bottle-sync` | `src/bottle/` | `BottleSyncProcessor` | Sincronización del catálogo maestro de botellas hacia las BD de tenants |
| `station-config` | `src/station/` | `StationConfigProcessor` | Creación de configuración de estaciones en background |

> **Requisito**: Redis debe estar corriendo en `localhost:6379` antes de iniciar la aplicación.

---

## Cron jobs y procesos automatizados

**No existen cron jobs ni tareas programadas** en este proyecto. No se usa `@nestjs/schedule` ni ningún módulo de planificación de tareas.

La verificación de suscripciones expiradas se realiza **en cada request** de autenticación (dentro del flujo de login y guards), no mediante un proceso periódico.

---

## Webhooks

### Stripe Webhook

| Campo | Valor |
| ----- | ----- |
| **Endpoint** | `POST /payments/webhook` |
| **Configuración** | `src/payments/payments.controller.ts` → `src/payments/payments.service.ts` |
| **Verificación** | Firma validada con `STRIPE_WEBHOOK_SECRET` via `stripe.webhooks.constructEvent()` |
| **Raw body** | Habilitado en `main.ts` (`rawBody: true`) |

**Eventos manejados:**

| Evento Stripe | Acción |
| ------------- | ------ |
| `checkout.session.completed` | Activa suscripción del cliente, guarda `stripe_customer_id` y `stripe_subscription_id` |
| `invoice.payment_succeeded` | Renueva fecha de suscripción |
| `invoice.payment_failed` | Envía email de pago fallido |
| `customer.subscription.deleted` | Marca suscripción como cancelada |
| `customer.subscription.updated` | Actualiza estado según el caso (cancelación, reactivación) |

> **Para configurar en Stripe Dashboard**: agregar la URL `https://tu-dominio.com/payments/webhook` como endpoint de webhook con los eventos listados arriba.

---

## Autenticación y autorización

![JWT](https://img.shields.io/badge/JWT-000000?style=flat&logo=jsonwebtokens&logoColor=white)
![Passport](https://img.shields.io/badge/Passport-34E27A?style=flat&logo=passport&logoColor=white)

| Aspecto | Detalle |
| ------- | ------- |
| **Estrategia** | JWT via `passport-jwt` (Bearer token en header `Authorization`) |
| **Expiración** | 8 horas |
| **Flujos** | Login de usuario de cliente (busca en todas las BD de tenants), Login de super admin (BD principal), Reset de contraseña vía OTP por email |
| **RBAC** | Sistema de roles y permisos granulares (resource + action) con guards personalizados |
| **WebAuthn** | Autenticación biométrica como segundo factor |
| **Suscripciones** | Los guards validan que la suscripción del cliente esté activa; retorna HTTP 402 si está expirada |

---

## Documentación de la API (Swagger)

![Swagger](https://img.shields.io/badge/Swagger-85EA2D?style=flat&logo=swagger&logoColor=black)

Swagger UI disponible en **http://localhost:3000/api** una vez el servidor esté corriendo.

- Soporta autenticación Bearer (persistente entre recargas).
- Documenta todos los endpoints del sistema.

---

## Scripts útiles

```bash
# Desarrollo con hot-reload
npm run start:dev

# Compilar para producción
npm run build

# Ejecutar en producción
npm run start:prod

# Lint
npm run lint

# Formato de código
npm run format

# Tests unitarios
npm run test

# Tests e2e
npm run test:e2e

# Tests con cobertura
npm run test:cov

# Abrir Prisma Studio (BD principal)
npx prisma studio --schema=./prisma/main/schema.prisma

# Migración segura de todos los tenants
./scripts/migrateClientSegure.sh
```

---

## 🗂️ Estructura del proyecto

```
AlliesBarService/
├── prisma/
│   ├── main/                   # Schema y migraciones de la BD principal
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── client/                 # Schema de BD por tenant (sin migraciones — usa db push)
│       └── schema.client.prisma
├── scripts/
│   ├── migrateClient.sh        # Migración rápida de tenants
│   └── migrateClientSegure.sh  # Migración segura con backups
├── src/
│   ├── main.ts                 # Bootstrap, CORS, Swagger, ValidationPipe
│   ├── app.module.ts           # Módulo raíz con todos los imports y config de Bull/Redis
│   ├── auth/                   # Autenticación JWT, OTP, WebAuthn, guards, estrategias
│   ├── bottle/                 # Catálogo de botellas + procesadores de importación/sync
│   ├── chat-bot/               # Integración con chatbot AWS Lambda
│   ├── client/                 # Gestión de clientes (bares)
│   ├── client-bottle/          # Botellas asignadas a clientes
│   ├── cocktail-menu/          # Menú de cócteles
│   ├── common/                 # QR codes, filtros de excepción, servicios compartidos
│   ├── config/                 # Variables de configuración (IMAGES_PATH)
│   ├── configuration/          # Configuración de negocio por tenant
│   ├── counter/                # Contadores de botellas
│   ├── customers/              # Clientes finales (consumidores)
│   ├── database/               # Creación dinámica de BD de tenants
│   ├── event/                  # Eventos
│   ├── images/                 # Upload y servicio de imágenes (filesystem)
│   ├── inventory/              # Inventario de botellas
│   ├── inventory-action/       # Historial de acciones sobre inventario
│   ├── inventory-label/        # Etiquetas de inventario
│   ├── lows/                   # Registro de bajas
│   ├── mail/                   # Correo transaccional (SMTP)
│   ├── middleware/             # Middleware de resolución de tenant y JWT
│   ├── notification/           # Notificaciones globales
│   ├── notification-client/    # Notificaciones por tenant
│   ├── payments/               # Stripe: checkout, suscripciones, webhook
│   ├── physical-inventory/     # Inventario físico
│   ├── pipe/                   # Pipes personalizados
│   ├── point-sale/             # Punto de venta
│   ├── pqr/                    # Solicitudes PQR (Peticiones, Quejas, Reclamos)
│   ├── prisma/                 # PrismaService + TenantPrismaService
│   ├── roles/                  # Gestión de roles y permisos
│   ├── station/                # Estaciones/sucursales + procesador de config
│   ├── super-user/             # Super administradores
│   ├── suppliers/              # Proveedores
│   ├── supplies/               # Insumos
│   ├── user/                   # Usuarios por tenant
│   └── web-authn-credential/   # Credenciales WebAuthn/biométricas
├── db_backups/                 # Backups generados por el script de migración
├── logs/                       # Logs de excepciones
├── uploads/                    # QR codes generados
├── ~/images/                   # Almacenamiento de imágenes (bottles, cocktails, etc.)
├── .env.example                # Template de variables de entorno
├── nest-cli.json
├── tsconfig.json
└── package.json
```

---

## Tests

![Jest](https://img.shields.io/badge/Jest-C21325?style=flat&logo=jest&logoColor=white)
![Supertest](https://img.shields.io/badge/Supertest-07BA82?style=flat)

```bash
# Unitarios
npm run test

# Unitarios en modo watch
npm run test:watch

# End-to-end
npm run test:e2e

# Cobertura
npm run test:cov
```

Framework de testing: **Jest** + **ts-jest** + **supertest** (e2e).

---

## CORS — Orígenes permitidos

Los siguientes orígenes están habilitados en `main.ts`:

- `https://alliesbar.com`
- `https://www.alliesbar.com`
- `https://dev.alliesbar.com`
- `http://localhost:5173`
- `http://127.0.0.1:5173`
