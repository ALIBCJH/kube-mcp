#!/usr/bin/env node
// kube-mcp: a small, read-only MCP server for Kubernetes.
//
// Step 1: one tool, list_pods. It talks to the Kubernetes API directly
// (no kubectl) and returns structured JSON instead of text tables.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import * as k8s from "@kubernetes/client-node";
import { z } from "zod";

// Reads the same kubeconfig kubectl uses (~/.kube/config or $KUBECONFIG).
const kubeConfig = new k8s.KubeConfig();
kubeConfig.loadFromDefault();
const core = kubeConfig.makeApiClient(k8s.CoreV1Api);

const server = new McpServer({ name: "kube-mcp", version: "0.1.0" });

server.registerTool(
  "list_pods",
  {
    title: "List pods",
    description:
      "List pods with their status, restart count and node. " +
      "Leave namespace empty to list pods in every namespace.",
    inputSchema: {
      namespace: z
        .string()
        .optional()
        .describe("Namespace to list. Omit for all namespaces."),
    },
    // Tells the client this tool never changes anything.
    annotations: { readOnlyHint: true },
  },
  async ({ namespace }) => {
    try {
      const result = namespace
        ? await core.listNamespacedPod({ namespace })
        : await core.listPodForAllNamespaces();

      const pods = result.items.map((pod) => ({
        namespace: pod.metadata?.namespace,
        name: pod.metadata?.name,
        phase: pod.status?.phase,
        restarts: (pod.status?.containerStatuses ?? []).reduce(
          (sum, c) => sum + c.restartCount,
          0,
        ),
        node: pod.spec?.nodeName,
      }));

      return {
        content: [{ type: "text", text: JSON.stringify(pods, null, 2) }],
      };
    } catch (error) {
      // Report the failure to the model instead of crashing the server.
      const message = error instanceof Error ? error.message : String(error);
      return {
        isError: true,
        content: [
          { type: "text", text: `Could not reach the cluster: ${message}` },
        ],
      };
    }
  },
);

// stdio transport: the MCP client starts this process and talks over
// stdin/stdout. Never console.log here; logs must go to stderr.
await server.connect(new StdioServerTransport());
console.error("kube-mcp running on stdio");
