# Reuniones · cómo ponerlo en marcha

Página pública: `/reunion/` (elegir día y horario, dejar datos).
Panel privado: `/reunion/admin/` (ver, confirmar, cancelar, bloquear días).
Datos: Supabase, plan gratis. La web sigue siendo estática en GitHub Pages.

Horarios: lunes a viernes, 10 a 13 y 16 a 19 h (hora de Mendoza), reuniones de 30 minutos,
con al menos 3 horas de anticipación y hasta 30 días adelante.

## 1. Crear el proyecto (una vez)

1. Entrá a supabase.com, creá la cuenta y una organización con el plan **Free**.
2. **New project**: nombre `reuniones`, una contraseña de base de datos (guardala en tu gestor; no hace falta pasármela),
   región **South America (São Paulo)**. Esperá a que termine de crearse.

## 2. Cerrar el registro y crear tu usuario

1. **Authentication → Sign In / Providers**: apagá **Allow new users to sign up**. Así nadie más puede crearse una cuenta.
2. **Authentication → Users → Add user → Create new user**: tu correo y una contraseña, con **Auto Confirm User** marcado.
   Es la que vas a usar en `/reunion/admin/`.

## 3. Crear las tablas y funciones

1. **SQL Editor → New query**.
2. Pegá todo `supabase/reuniones.sql`.
3. Buscá `TU-CORREO@EJEMPLO.COM` y cambialo por el mismo correo del paso 2.
4. **Run**. Si avisa que la consulta modifica la base, confirmá.

## 4. Pasarme dos datos públicos

En **Settings → API Keys** (o el botón **Connect** arriba):

- **Project URL**: `https://xxxxxxxx.supabase.co`
- **Publishable key**: empieza con `sb_publishable_`

Las dos están hechas para ir en una página web. **La secret key (`sb_secret_…`) no se comparte ni se pega en ningún lado.**
Con esos dos datos completo `public/reunion/config.js`.

## Cambiar horarios más adelante

En **Table Editor**, elegí el esquema `reunion`:

- `franjas`: una fila por día y franja (`dia` 1 = lunes … 7 = domingo; `desde` y `hasta` en hora de Mendoza).
- `ajustes`: duración, anticipación mínima, días hacia adelante y límites.
- Si cambiás días u horarios, acordate de actualizar las tres pastillas de texto de `public/reunion/index.html`.

## Seguridad (resumen)

- Las tablas están en un esquema que la API pública no expone, con RLS activado y sin políticas.
- Desde la web solo se puede: ver qué horarios están libres y reservar uno. Nunca se ven datos de otras personas.
- La base impide dos reuniones superpuestas, aunque dos personas reserven a la vez.
- Límites: 2 reuniones futuras por correo y 12 reservas nuevas por hora en total.
- El panel exige iniciar sesión, y además que el correo esté en `reunion.admins`.
- La página no carga código de terceros y tiene una política de contenido que solo permite hablar con Supabase.

## Pausa del plan gratis

Supabase pausa los proyectos gratis que pasan una semana sin uso. El workflow
`.github/workflows/reunion-mantener.yml` consulta los horarios cada 3 días para evitarlo.
Si igual se pausa, en el panel de Supabase aparece **Resume project** y vuelve con todos los datos.
