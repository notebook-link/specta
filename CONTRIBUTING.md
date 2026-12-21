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
