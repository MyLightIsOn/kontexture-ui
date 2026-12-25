Build the page with Shoelace 2.20.1 web components. Use a Shoelace component wherever one fits the
job, and write plain HTML only for what Shoelace has no component for. Do not use any other library
or framework.

Load Shoelace with exactly these two tags. The files are served from the same origin. Nothing else
can be loaded from the network, including a CDN.

```html
<link rel="stylesheet" href="/shoelace/themes/light.css" />
<script type="module" src="/shoelace/shoelace-autoloader.js"></script>
```

Everything else goes in the one HTML file.
