# Security

The desktop main window can call only the configured learning commands. The native Rust backup dialog controls the chosen export location. No frontend permission provides direct filesystem or shell access. CSP allows bundled resources and IPC. Development adds the local Vite origin. Import parses text as JSON, validates the format and caps payload size before replacing data. Rich HTML is outside the starter package contract.

The app records learner data on the current device and does not send learning history to a server. JSON backups carry answers and local history in plain text. Browser storage may be cleared or evicted. Desktop persistence depends on access to the app-data directory.
