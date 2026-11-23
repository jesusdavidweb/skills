# MCP HTTP Authorization

Authorization is optional overall but the HTTP authorization specification defines an OAuth 2.1-based flow. Protected MCP servers act as resource servers.

For revisions 2025-06-18 through 2026-07-28, core requirements include Protected Resource Metadata (RFC 9728) for discovery and Resource Indicators (RFC 8707). Clients include the target `resource` in authorization/token requests; servers validate that presented tokens were issued for that MCP resource. Token passthrough to upstream services is unsafe and should not be used as an authorization shortcut.

For 2026-07-28, follow the issuer validation and client registration rules. Check authorization server capabilities before using Client ID Metadata Documents or Dynamic Client Registration.

STDIO servers should obtain credentials from their environment rather than applying the HTTP OAuth flow.

## Sources
- https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization
- https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization
