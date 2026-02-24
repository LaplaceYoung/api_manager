English | [简体中文](./README.md)

# KeyForge

A local-first API key management tool for AI developers. Built on a zero-knowledge architecture with high-strength encryption and a local proxy hub, eliminating the risks of scattered keys and hardcoded plaintext credentials.

---

## Core Features

### Encrypted Vault

- Master password system: Argon2id key derivation + AES-256-GCM symmetric encryption
- Zero-disk-write policy: master key exists only in runtime memory, never persisted to disk
- Auto-lock: automatically clears frontend memory and locks after idle timeout

### Key Lifecycle Management

- Full CRUD: supports multiple providers (OpenAI / Anthropic / Google / DeepSeek, etc.)
- Masked display: keys shown in masked format by default (e.g. `sk-proj-••••••••abcd`)
- One-click copy: writes to system clipboard with automatic 30-second expiry
- Custom host: configure independent Base URLs per key

### Connectivity Testing

- Lightweight HTTP requests to verify key validity per provider
- Three-color status: valid (green) / invalid (red) / timeout (gray)

### Local Proxy Hub

- Zero-config proxy service running on `127.0.0.1:8080`
- Smart routing: automatically injects the corresponding key based on request endpoint
- Complete decoupling of business code from API keys

### Interface and Themes

- 5 theme styles: Cyber Industrial / Aurora Ice / Dark Violet Gold / Abyss Titanium / Forest Emerald
- Global panel transparency control
- Bilingual interface (Chinese / English)

---

## Tech Stack

| Layer            | Technology                            |
| ---------------- | ------------------------------------- |
| Host Environment | Tauri 2.0                             |
| Core Backend     | Rust                                  |
| UI Frontend      | React 19 + TypeScript + Vite 7        |
| Styling          | Tailwind CSS 4 + shadcn/ui (Radix UI) |
| Local Storage    | SQLite (rusqlite)                     |
| Encryption       | Argon2id + AES-256-GCM                |
| Networking       | reqwest + hyper                       |

---

## Quick Start

### Prerequisites

- Node.js >= 18
- Rust >= 1.70
- System build tools (Windows: Visual Studio Build Tools / MSVC)

### Development

```bash
# Install frontend dependencies
npm install

# Start development server (frontend + Tauri)
npm run tauri dev
```

### Build Installer

```bash
npm run tauri build
```

Build output is located at `src-tauri/target/release/bundle/nsis/KeyForge_<version>_x64-setup.exe`.

---

## Project Structure

```
.
├── src/                    # React frontend source
│   ├── components/         # UI components and views
│   ├── contexts/           # React Context (theme management)
│   ├── styles/             # Theme style definitions
│   ├── i18n.tsx            # Internationalization
│   └── App.tsx             # App entry point
├── src-tauri/              # Tauri / Rust backend
│   ├── src/
│   │   ├── commands.rs     # Tauri commands (vault, keys, proxy)
│   │   ├── db.rs           # SQLite database operations
│   │   ├── encryption.rs   # Encryption module (Argon2id + AES-GCM)
│   │   ├── proxy_server.rs # Local proxy server
│   │   └── state.rs        # Application state management
│   ├── icons/              # App icons
│   └── tauri.conf.json     # Tauri configuration
├── index.html              # HTML entry
├── vite.config.ts          # Vite configuration
└── package.json
```

---

## License

MIT
