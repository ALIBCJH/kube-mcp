# kube-mcp

A small, read-only MCP server for Kubernetes, written in TypeScript.

It talks to the Kubernetes API directly (no kubectl) and returns structured JSON.

**Status: early.** One tool so far. It passes an MCP handshake and reports a clear error when the cluster is unreachable; it has not yet been run against a live cluster. Planned next: `get_pod_logs`, `list_events` and a `triage` tool that answers "what is broken?" in one call.

## Requirements

- Node.js 22.19 or newer (`nvm use` picks it up from `.nvmrc`)
- A kubeconfig that can reach a cluster (`~/.kube/config` or `$KUBECONFIG`)

## Run

```bash
nvm use
npm install
npm run build
npm start        # or: npm run dev
```

## Tools

| Tool | What it does |
|---|---|
| `list_pods` | Lists pods with phase, restart count and node. Optional `namespace`. |

## Use with Claude Code

```bash
claude mcp add kube-mcp -- node /absolute/path/to/kube-mcp/dist/index.js
```

## Safety

Every tool is read-only. The real boundary is still the Kubernetes permissions (RBAC) of the account in your kubeconfig: point the server at a read-only account for anything that matters.

## License

MIT
