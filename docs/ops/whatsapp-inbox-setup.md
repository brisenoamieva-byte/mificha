# WhatsApp inbox (Cloud API)

Bandeja interna: `/fut/interno/whatsapp`  
Webhook: `https://www.mificha.mx/fut/api/whatsapp/webhook`

## Variables

En Vercel / `.env.local`:

```
WHATSAPP_WEBHOOK_VERIFY_TOKEN=<token_largo_secreto>
WHATSAPP_APP_SECRET=<app_secret_de_meta>   # opcional pero recomendado
WHATSAPP_CLOUD_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=1440399339160246
```

## Conectar en Meta (paso a paso)

1. [developers.facebook.com](https://developers.facebook.com) → app **MiFicha**.
2. WhatsApp → **Configuración**.
3. En **Webhook**:
   - URL de callback: `https://www.mificha.mx/fut/api/whatsapp/webhook`
   - Token de verificación: el mismo de `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
4. Verificar y guardar.
5. Suscribir el campo **messages**.
6. En WhatsApp Manager, confirma que el número `+52 442 336 1602` está en esa app.

## Probar

1. Desde un celular, escribe a **442 336 1602**.
2. Abre `https://www.mificha.mx/fut/interno/whatsapp` (solo Ricardo / founder).
3. Debe aparecer el hilo; puedes responder desde ahí (ventana 24h).
