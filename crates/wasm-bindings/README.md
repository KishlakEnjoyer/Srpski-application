# Web engine

The generated wasm-bindgen files go in the ignored platform-adapter directory. The application bundles them and the built web service worker precaches the Wasm asset. The Rust release and CLI crate must use the same wasm-bindgen version.
