# MCP Transport and Lifecycle

MCP uses UTF-8 JSON-RPC over stdio or Streamable HTTP. In revision 2026-07-28, each request carries protocol metadata and clients can optionally call `server/discover`. Streamable HTTP has request-scoped responses and no protocol session header. Check the transport requirements for headers, origin validation and resumption.

For clients on revision 2025-11-25 or earlier, use the matching `initialize` handshake and transport rules. Streamable HTTP in 2025-03-26 through 2025-11-25 can use protocol sessions. Keep stdio diagnostic logs on stderr in both cases.

## Sources
- https://modelcontextprotocol.io/specification/2026-07-28/basic/transports
- https://blog.modelcontextprotocol.io/posts/2026-07-28/
- https://modelcontextprotocol.io/specification/2025-11-25/basic/transports
- https://modelcontextprotocol.io/specification/2025-06-18/basic/lifecycle
