// Runs entirely in a disposable worker, without a session or document.
self.onmessage = async ({ data: { code, indexURL, wasm, zip, lock } }) => {
  self.onmessage = null;
  try {
    const files = new Map([
      ["pyodide.asm.wasm", wasm],
      ["python_stdlib.zip", zip],
      ["pyodide-lock.json", lock],
    ]);
    const fetchPackage = self.fetch.bind(self);
    self.fetch = async (url, options) => {
      const target = String(url);
      if (!target.startsWith(indexURL)) throw Error("Unsupported package URL");
      const key = target.slice(indexURL.length);
      if (files.has(key))
        return new Response(files.get(key), {
          headers: {
            "Content-Type": key.endsWith(".wasm")
              ? "application/wasm"
              : "application/octet-stream",
          },
        });
      return fetchPackage(target, {
        ...options,
        credentials: "omit",
        redirect: "error",
      });
    };
    const py = await self.loadPyodide({ indexURL });
    let remaining = 2000;
    const send = (type, text) => {
      if (remaining-- > 0) postMessage({ type, text });
      else if (remaining === -1) postMessage({ type: "limit" });
    };
    py.setStdout({ batched: (text) => send("stdout", text) });
    py.setStderr({ batched: (text) => send("stderr", text) });
    await py.loadPackagesFromImports(code, {
      messageCallback: (text) => send("stdout", text),
      errorCallback: (text) => send("stderr", text),
    });
    if (py.loadedPackages.matplotlib) {
      py.globals.set("_display_png", (value) =>
        send("image", "data:image/png;base64," + value),
      );
      await py.runPythonAsync(`
import matplotlib
matplotlib.use("agg")
import matplotlib.pyplot as plt
def _show(*args, **kwargs):
    import base64, io
    for number in plt.get_fignums():
        buf = io.BytesIO()
        plt.figure(number).savefig(buf, format="png", bbox_inches="tight")
        _display_png(base64.b64encode(buf.getvalue()).decode())
    plt.close("all")
plt.show = _show
`);
    }
    await py.runPythonAsync(code);
    postMessage({ type: "done" });
  } catch (e) {
    postMessage({ type: "error", text: String(e) });
  }
};
