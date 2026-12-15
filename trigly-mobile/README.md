# Trigly mobile

The Expo Router mobile companion to the Trigly triangle calculator. Enter three
coordinate points to calculate and preview a triangle, then open **Insights**
for its sides, angles, centers, and inscribed/circumscribed circle measurements.

## Run locally

```bash
npm install
npm start
```

The calculator calls the equations API at `http://localhost:8081` by default.
Set `EXPO_PUBLIC_API_URL` to the reachable API base URL when running on a
physical device or a different host. For example:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.25:8081 npm start
```

The API host must be reachable from the device and allow requests from the
mobile app. For Expo web, the API allows `http://localhost:3000` and
`http://localhost:8089` by default. If you run Expo web on another port, set
`APP_CORS_ALLOWED_ORIGINS` on the API to a comma-separated list that includes
that exact web origin, then restart the API.

## Supabase authentication

Create `trigly-mobile/.env` with the public Supabase project URL and anon key:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
EXPO_PUBLIC_API_URL=http://192.168.1.25:8081
```

Restart Expo after changing environment variables. In Supabase, enable the
desired email and Google providers and add `triglymobile://auth/callback` to
Authentication > URL Configuration > Redirect URLs for installed development
or production builds. For web, also allow the web app origin with
`/auth/callback`.

Expo Go uses a temporary callback URL based on the development server, such as
`exp://192.168.1.25:8081/--/auth/callback`. Add the exact URL generated for
your current Expo Go session to Supabase's Redirect URLs; it can change when
the server address or port changes. If this callback is not allowed, Supabase
can send the browser to the configured Site URL (often the deployed web app)
instead of returning to the mobile app. For a stable callback, use a
development or production build and allow `triglymobile://auth/callback`.

Google OAuth must be configured with the provider credentials in the Supabase
dashboard. Keep the provider's OAuth callback URL pointed at Supabase; the
mobile deep link is configured separately under Supabase Redirect URLs.

On mobile, PKCE sessions are persisted in Expo SecureStore. After sign-in,
the app opens saved calculations; expand **Equations & working** to see circle
and line equations and the calculation steps. Calculations are saved only when
the user explicitly chooses **Save to history**.

## Validation

```bash
npm run lint
npx tsc --noEmit
```
