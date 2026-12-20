# RelicKit UI downloads

All 42 controls are available in the [GitHub release](https://github.com/brajesh31-dev/relickit-ui/releases/tag/v1.0.0). The public gallery is a separate deployment and keeps its original soundtrack. Downloadable packages keep the original artwork and interactions, with replacement audio credited in each package.

## Install

From GitHub Packages, signed in to that registry:

```sh
npm i @brajesh31-dev/relickit-ui --registry=https://npm.pkg.github.com
npm i @brajesh31-dev/relickit-wayfinder --registry=https://npm.pkg.github.com
```

Use the first command for all 42 controls and the second for the Wayfinder alone. The release has a tarball for each control. Replace `wayfinder` with the component's folder name. To install an exact version, append `@1.0.0` to its package name.

```js
import '@brajesh31-dev/relickit-wayfinder';
// The import registers <fellowship-wayfinder>.
```

Public npm is a separate registry. A staged version is not installable there until the owner approves it. No account is needed to download a GitHub release tarball or use pinned CDN files.

## Use without a bundler

```html
<script defer src="https://cdn.jsdelivr.net/gh/brajesh31-dev/relickit-ui@v1.0.0/wayfinder/wayfinder.js"></script>
<fellowship-wayfinder></fellowship-wayfinder>
```

- [Registry index](https://cdn.jsdelivr.net/gh/brajesh31-dev/relickit-ui@v1.0.0/registry.json)
- [Example registry item](https://cdn.jsdelivr.net/gh/brajesh31-dev/relickit-ui@v1.0.0/r/wayfinder.json)
- [SHA256SUMS](https://github.com/brajesh31-dev/relickit-ui/releases/download/v1.0.0/SHA256SUMS)
- [Interaction choreography](CHOREOGRAPHY.md)

For an offline preview, extract the release's source ZIP and serve its top level with a static HTTP server. Open `gallery/` for the controls, or the component's directory for its standalone demo. The 42 component scripts do not fetch their artwork or audio at runtime. Enable sound only if you want it; the mute switch and reduced-motion behavior still apply.

If the main jsDelivr hostname returns a repository-size error, use its pinned mirror. These two files were verified byte-for-byte through it: [Furnace](https://gcore.jsdelivr.net/gh/brajesh31-dev/relickit-ui@v1.0.0/furnace/furnace.js) and [Quillline](https://gcore.jsdelivr.net/gh/brajesh31-dev/relickit-ui@v1.0.0/quillline/quillline.js). The source ZIP remains the offline fallback.
