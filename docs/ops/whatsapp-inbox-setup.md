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
5. Suscribir el campo **messages** (y **statuses** si aparece).
6. Suscribir el WABA a la app (si `subscribed_apps` está vacío):
   `node tmp/_subscribe-waba-app.mjs`
7. En WhatsApp Manager, confirma que el número `+52 442 336 1602` está en esa app.

## Probar

1. Desde un celular, escribe a **442 336 1602**.
2. Abre `https://www.mificha.mx/fut/interno/whatsapp` (solo Ricardo / founder).
3. Debe aparecer el hilo; puedes responder desde ahí (ventana 24h).

## Plantilla reactivación

- Nombre: `mificha_ficha_incompleta` (`es_MX`, UTILITY)
- WABA: `1879484200138589`
- Crear/status: `node tmp/_create-ficha-template.mjs status`
- Envío cuando esté APPROVED:
  ```
  # .env.local
  WHATSAPP_FICHA_TEMPLATE=mificha_ficha_incompleta
  WHATSAPP_FICHA_TEMPLATE_LANG=es_MX
  node tmp/wa-send-ficha-reactivate-day1.mjs dry-run 20
  node tmp/wa-send-ficha-reactivate-day1.mjs test
  node tmp/wa-send-ficha-reactivate-day1.mjs send 40
  ```
- Fallback ya APPROVED: `ficha_siguiente` (mismo shape de 4 vars).

## Cómo responder si preguntan “¿esto qué es?”

No solo pedir foto. Explicar en tono papá a papá, **en positivo** (evitar “no es cobro / no es gobierno / no es tarjeta”: confunde más).

1. **Qué es:** MiFicha, app **gratis** para familias de futbol formativo en México.
2. **Para qué:** ficha del jugador en un solo lugar (foto, datos, link para el equipo/academia).
3. **Por qué les escribimos:** alguien empezó la ficha en mificha.mx y quedó incompleta.
4. **Cierre:** link del mensaje anterior (~2 min); si no les interesa, que lo digan y no insistimos.

Borrador listo:

```
Claro, con gusto.

MiFicha es una app gratis para familias de futbol formativo en México.
Ahí armas la ficha de tu jugador (foto y datos) y te queda un link listo para mandarla al equipo o a la academia.

Te escribimos porque alguien empezó una ficha en mificha.mx y quedó incompleta.

Si es tuya o de tu hijo/a, con el link del mensaje anterior la terminas en como 2 minutos.
Si no te late, dímelo y no te molestamos más.
```

