# Permission model

| Verb | Covers |
|---|---|
| read | list, get, search, attachments (including download links and source-copying them into drafts), headers, folders |
| draft | create and update drafts, stage attachment bytes via `upload_link` or POST /upload |
| send | send a draft |
| organize | move (including junk/archive), mark read/unread |
| delete | move to Trash |

Effective permissions on a mailbox are the union of the mailbox's `public` list and the key's explicit grant. Every mailbox-scoped tool takes an optional `mailbox` parameter, defaulting to the key's `default_mailbox`; `list_accounts` and `upload_link` are not mailbox-scoped. `upload_link` and the `/upload` endpoint accept any key holding `draft` on at least one mailbox. The `/upload/<token>` endpoint takes no key: the link authorizes staging one file for the key that requested it. The `/download/<token>` endpoint takes no key either: the link itself, issued only to keys holding `read`, authorizes fetching that one attachment until it expires.
