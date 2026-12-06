# VeriOps

The VeriOps website is a statically rendered Astro site with a Cloudflare Pages Function for contact enquiries.

## Local development

```sh
npm install
npm run dev
```

Run `npm run check` and `npm run build` before publishing.

## Cloudflare Pages deployment

Connect this GitHub repository to a Cloudflare Pages project and use:

- **Production branch:** `main`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Pages deploy command (if your build system asks for one):** `npm run deploy`

The `deploy` script runs `wrangler pages deploy` for the Pages project named `veriops`. If you named your project differently, update `--project-name` in the script. Do not use `wrangler deploy`: that deploys a Worker, not this Pages site. If you connected the repository using Cloudflare Pages Git integration, leave any custom deploy command unset; Pages handles deployment after the build.

If running the deploy script through a generic CI/build system, provide `CLOUDFLARE_ACCOUNT_ID` and a scoped `CLOUDFLARE_API_TOKEN` as encrypted environment secrets. Set these **encrypted Pages Function secrets/environment variables** in the Cloudflare dashboard:

- `RESEND_API_KEY` — a Resend API key allowed to send email.
- `RESEND_FROM_EMAIL` — a sender address on a domain verified with Resend, for example `VeriOps <website@your-verified-domain>`.

The contact function sends enquiries to `rakesh@veriops.in`. Until both variables are configured with valid values, the form returns an explicit service-unavailable error; it never reports a message as sent when delivery is not configured. Do not commit credentials.

After connecting the project, configure the production domain in Cloudflare Pages and verify the site and `/api/contact` endpoint. The canonical URL and sitemap currently use `https://veriops.in/`; update that value in `astro.config.mjs`, `public/sitemap.xml`, and the structured data if the production domain differs.

## Site experience

The site is fully rendered as HTML for search and accessibility. A short, one-time-per-tab-session cursor choreography runs in the hero for visitors with motion enabled; it is decorative, does not intercept interaction, and respects reduced-motion preferences. The founder portrait area is intentionally a replaceable placeholder because no photograph was supplied.
