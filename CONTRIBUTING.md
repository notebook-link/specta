## Contributing

### Development install

- Create a Conda environment

```bash
mamba create -n specta-dev python nodejs jupyterlab "jupyterlite-core>=0.7" "jupyterlite-xeus>=4.0.0"
mamba activate specta-dev
```

- Install `specta` in editable mode

```bash
pip install -e .
```

- Build and serve the demo

```bash
npm run build:demo
cd demo
python -m http.server -d _output
```

- After changing the source, rebuild the app and the extension then update the demo

```bash
npm run build:all:dev
npm run update:demo
```

Calling `update:demo` instead of `build:demo` is faster as it does not rebuild the JupyterLite instance.

### UI tests

The UI tests live in `ui-tests/`. They build a small JupyterLite site with Specta and a `xeus-python` kernel, serve it on `http://127.0.0.1:8000` and check with [Playwright](https://playwright.dev) that Specta renders.

With the development environment active and `specta` installed and built as described above:

```bash
cd ui-tests
npm install
npx playwright install chromium
npm run build   # build the JupyterLite site into ui-tests/dist
npm test        # serve the site and run the tests
```

Rebuild the site with `npm run build` after rebuilding Specta. Use `npm run test:debug` to step through a test and `npm run test:report` to open the last report.

#### Reference screenshots

One test compares the rendered notebook with a reference screenshot committed in `ui-tests/tests/specta.spec.ts-snapshots/`. Fonts render differently from one system to another, so the reference must be generated on Linux, like CI.

When a change to Specta's rendering is intended, comment `please update snapshots` on the pull request. The `Update Playwright Snapshots` workflow regenerates the reference on CI and pushes it to the pull request branch. Only the repository owners, organization members and collaborators can trigger it, and only for a pull request that was not pushed to after the comment. For a pull request opened from a fork, the workflow cannot push (its token is limited to this repository): download the `playwright-snapshots` artifact of the run and commit its images instead.

To generate the reference locally instead, use the official Playwright Ubuntu image, which matches CI. Rebuild the site, then from `ui-tests/`:

```bash
npm start &   # serve the site on the host
podman run --rm --network host --ipc host -v "$PWD":/work:Z -w /work \
  mcr.microsoft.com/playwright:v1.66.1-noble npm run test:update
```

`docker` works in place of `podman`. Keep the image version equal to the `@playwright/test` version in `ui-tests/package-lock.json`. When the comparison fails on CI, the downloaded `specta-playwright-report` artifact holds the expected, actual and diff images.
