# Tools

| Tool | Description |
|---|---|
| `list_accounts` | List accessible mailboxes, their permissions, and the default mailbox. |
| `list_folders` | List folders and identify special roles such as inbox, junk, trash, archive, drafts, and sent. |
| `list_messages` | List messages with concise metadata and snippets; defaults to the newest 20 unread inbox messages. |
| `search_messages` | Search one folder by text, sender, subject, or date range. |
| `get_message` | Read a message with its envelope and authentication summary; the body arrives as markdown with links preserved, `raw` returns the unconverted stored body, and `body_offset` pages bodies past the 30k-character window. Optional raw headers. |
| `get_attachment` | Fetch one attachment as text or base64, subject to the 10 MB cap; also returns a temporary download URL when `public_url` is configured. |
| `upload_link` | Get a temporary single-use URL for uploading one file to attach to a draft; requires `public_url`. |
| `create_draft` | Create a fresh or server-threaded reply draft without sending it; attachments are passed by reference. |
| `update_draft` | Update supplied draft fields while preserving the others, and return the current draft ID; providing attachments replaces the set. |
| `send_draft` | Send an existing draft, which is the only way MailMCP sends mail. |
| `move_message` | Move messages to a folder or to junk, archive, or inbox. |
| `mark_read` | Mark messages as read. |
| `mark_unread` | Mark messages as unread. |
| `trash_message` | Move messages to Trash without permanently deleting them. |

## Attachment downloads

Some MCP clients drop binary tool results. When the config sets `public_url`, `get_attachment` also returns a link, `<public_url>/download/<token>`, that serves the file over plain `GET` with no bearer token. Anyone holding the link can fetch that one attachment until it expires, 30 minutes after creation; it can be reused until then. Links are lost on server restart.

`public_url` is the externally reachable base URL of the server, and a reverse proxy in front of it must forward `/download/` and `/upload/`. The token is part of the path, so exclude both paths from the proxy's access logs.

## Outgoing attachments

Attachment bytes never travel through tool arguments. Each `attachments` entry in `create_draft` and `update_draft` is one of:

- `{ filename, mime_type, upload_id }` attaches bytes staged beforehand over HTTP: `POST` the raw file as the request body, answered with `{ upload_id, size, expires_at }`. Post either to a link from `upload_link`, `<public_url>/upload/<token>`, which needs no bearer token, or to `/upload` with the same bearer token as `/mcp`. A link expires after 10 minutes and works for one successful upload; rejected uploads do not use it up. Uploads are capped at 3 MB each, expire after 30 minutes, are visible only to the key that staged them, and count toward a 30 MB per-key quota of live staged bytes. Staged uploads and links are lost on server restart.
- `{ source_message_id, source_index, filename? }` copies an attachment from an existing message in the same mailbox (indexes come from `get_message`); requires `read` permission. `filename` overrides the source's name.

A single call accepts at most 10 attachment entries, and every outgoing attachment is capped at 3 MB regardless of source.
