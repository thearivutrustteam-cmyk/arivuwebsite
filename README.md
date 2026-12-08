# The Arivu Initiative: website

Static site for The Arivu Initiative. No build step: plain HTML, CSS, and JavaScript, served as-is.

```
index.html     page content and sharing metadata
arivu.css      layout, design tokens, and motion
arivu.js       mobile navigation, section reveals, and the on-demand map
assets/        Arivu mark, favicon, responsive workshop photos, social image, and Host Grotesk fonts
.nojekyll      tells GitHub Pages to serve files as-is (skips Jekyll)
LICENSE.txt    CC BY 3.0 licence for the HTML5 UP "Story" template
```

## Preview locally

Open `index.html` in a browser, or run `python3 -m http.server 8000` in this folder and visit http://localhost:8000.

## Deploy on GitHub Pages

1. Create a new **public** repository on GitHub.
2. Upload these files to the repo root (`index.html` must be at the top level, not inside a subfolder), or push with git:
   ```
   git init
   git add .
   git commit -m "Initial site"
   git branch -M main
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```
3. In the repo: **Settings → Pages → Build and deployment**. Source: **Deploy from a branch**, branch **main**, folder **/ (root)**, then Save.
4. After a minute or two the site is live at `https://<user>.github.io/<repo>/`.

## Custom domain (Porkbun)

1. In the repo: **Settings → Pages → Custom domain**, enter your domain (e.g. `example.org`) and Save. Do this *before* changing DNS. GitHub creates a `CNAME` file in the repo.
2. In Porkbun: **Domain Management → DNS Records**. Delete any default parking records (ALIAS/CNAME on the root), then add:

   | Type  | Host  | Answer                    |
   |-------|-------|---------------------------|
   | A     | (blank) | 185.199.108.153         |
   | A     | (blank) | 185.199.109.153         |
   | A     | (blank) | 185.199.110.153         |
   | A     | (blank) | 185.199.111.153         |
   | CNAME | www   | `<user>.github.io`        |

3. Wait for DNS to propagate (can take up to 24 hours), then tick **Enforce HTTPS** in Settings → Pages.

## Credits

Design adapted from [Story by HTML5 UP](https://html5up.net/story), used under CC BY 3.0. Keep the credit in the footer.

## Social previews

The Open Graph image is `assets/arivu-social.jpg`. The canonical URL and social metadata point to `https://thearivuinitiative.org/`. If publishing to a different URL, update the canonical link, `og:url`, and absolute `og:image` URL in `index.html`.

Contact links use `info@thearivuinitiative.org`. The map loads only when requested. The direct Google Maps link remains available independently of JavaScript.

Host Grotesk is self-hosted. Its SIL Open Font License is in `assets/host-grotesk-OFL.txt`.
