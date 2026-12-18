# cpa-users: User access for CLIProxyAPI

[简体中文](README.md) · **English** · [Español](README.es.md)

Share a CLIProxyAPI (CPA) instance without sharing your own API key. Issue one or more keys per user, choose **which models each user can see and use**, set **spending and request limits**, and track **usage** in the CPA management panel.

- The admin page opens inside **Oh My CPA (OMC)** or the **CPA Management Center (CPAMC)** and follows the host panel’s theme and sign-in state.
- Share the **My usage** link with users. They can enter their own API key to see costs, remaining quota, active requests, available models and prices.
- Native CPA `api-keys` are not subject to the plugin’s limits. Reserve them for administrators.

**Language:** Both pages support Simplified Chinese, English and Spanish. **Auto** uses the panel language when available, then the browser’s preferred languages, with English as the fallback. You can also pick a language on the sign-in screen or dashboard. The browser remembers your choice.

## Features

| Feature | How it works |
|---|---|
| Multiple API keys per user | By default, a key starts with `sk-cu-` followed by 40 random characters. The full key appears only once. The plugin stores a SHA-256 hash and a masked hint, not the full key. |
| Model groups | Reuse a list of allowed models and grant individual users access to additional models. Wildcards are supported. `*` allows all models. |
| Filtered model lists | `/v1/models`, `/v1beta/models` and Claude-style lists show only the models the user can access. |
| Access checks | Requests for unauthorized models return HTTP 403 in the client’s OpenAI, Claude or Gemini error format before reaching the provider. |
| Cost estimates | Set a price per request or per million tokens, with separate rates for input, cached input and output. |
| Automatic pricing | By default, the plugin looks up official USD prices every 12 hours, checking the [LiteLLM price list](https://github.com/BerriAI/litellm/blob/main/model_prices_and_context_window.json) first, then OpenRouter. It matches exact model names and skips reseller and third-party cloud prices. New models trigger an earlier lookup. When a price becomes available, the plugin recalculates previously unpriced usage recorded at zero cost. Manual prices, including patterns such as `gpt-6*`, always take precedence and are never overwritten. |
| Usage limits | Set daily, monthly and lifetime spending limits, daily and monthly token and request limits, maximum concurrent requests, requests per minute (RPM) and an expiration date. Quota and rate limits return HTTP 429 with `Retry-After` when a retry time is known. |
| Live activity | Every 3 seconds, the admin page refreshes each user’s active requests and request count for the last minute. |
| Usage reports | Track costs and tokens by user, key, model or day. Traffic from native CPA keys appears under **Other / Native keys**. |
| Endpoint restrictions | Plugin keys work only on endpoints the plugin can check, including chat, completions, responses, messages, Gemini `generateContent` and model lists. Endpoints that bypass these checks, such as alpha search, realtime, live, video and text-to-speech, are blocked. |
| Request log | See the model, status, token count, duration, time to first token and any failure reason for each request. |

## Requirements

- CLIProxyAPI **v8.0.37 or later**, built **with plugin support**. The `no-plugin` build does not work. The plugin was tested on CPA v8.0.57.
- To build from source, use Go 1.24 or later and a C compiler. The plugin is a shared library built with cgo and includes SQLite.

## Install from the plugin store (recommended)

Add this plugin source:

```text
https://raw.githubusercontent.com/deepfry666/cpa-users/main/registry.json
```

**Oh My CPA:** Go to **Settings → Plugin store → Third-party sources** and add the URL above. In the store, look for **用户分发** and enter the plugin ID `cpa-users` to confirm installation.

**CPAMC:** Add the URL to `plugins.store-sources` in `config.yaml`, then install `cpa-users` from the plugin store.

After installation, set at least these two options in the plugin settings:

| Setting | Example | Purpose |
|---|---|---|
| `public_base_url` | `https://cpa.example.com` | The address users visit to reach CPA. The plugin builds the usage link and setup instructions from it. In OMC, the page itself is hosted on the console’s domain, not CPA’s. |
| `timezone` | `Asia/Shanghai` | Determines when each day and month starts for quotas and reports. |

In Docker, the default `db_path` is `plugins/cpa-users.db`. Mount the `plugins` directory on persistent storage so the database survives container replacement.

## Build from source

```bash
make build      # Output: dist/plugins/<os>/<arch>/cpa-users.{dylib,so,dll}
make test       # Go unit and integration tests
```

For a Linux server, build on Linux or use Docker:

```bash
docker run --rm -v "$PWD":/src -w /src golang:1.24 make build
```

## Install manually

1. Copy the library to `plugins/<os>/<arch>/` under the **CPA working directory**. Use the filename `cpa-users.<ext>`, for example `plugins/linux/amd64/cpa-users.so`.
2. Enable the plugin in CPA’s `config.yaml`:

   ```yaml
   plugins:
     enabled: true
     dir: "plugins"
     configs:
       cpa-users:
         enabled: true
         priority: 10
         timezone: "Asia/Shanghai"       # Daily and monthly reset times
         db_path: "plugins/cpa-users.db" # An absolute path is recommended
   ```

3. Restart CPA and open the management panel. Select **用户 · Users** in the sidebar.

## Set up access and check usage

1. **Pricing:** Most models get official prices automatically. Enter prices for models without a match, usually internal CPA names or aliases. Editing a price stops automatic updates for that model. Select **Use official price** to resume them.
2. **Model groups:** For example, create a Basic group with `gpt-5*` and `deepseek-v4-flash`, and an All group with `*`. Select **Refresh from CPA** to reload the models available through CPA’s credentials.
3. **Users:** Select **New user**, choose a group, add any extra models and set spending, concurrency and RPM limits. Saving the user opens the dialog to issue an API key.
4. **Share access:** Select **Copy setup instructions**. The instructions include the base URL, the API key and the usage link. Send them privately to the user.
   - OpenAI-compatible clients: set the base URL to `https://cpa.example.com/v1`.
   - Claude Code: set `ANTHROPIC_BASE_URL=https://cpa.example.com` and `ANTHROPIC_AUTH_TOKEN=<API_KEY>`.
5. **Monitor usage:** **Overview** shows daily usage, each user’s progress toward their limits and a breakdown by model. Check **Request log** to see why a request failed.

The admin page does not require a separate account:

- **OMC** adds its saved management key on the server. The browser does not send the key to the management API directly.
- **CPAMC** reuses the management key saved when you selected **Remember password**. Otherwise, the plugin asks for it once and keeps it only in the current tab.

## Configuration

| Setting | Default | Description |
|---|---|---|
| `db_path` | `plugins/cpa-users.db` | SQLite file. Relative paths start at the CPA working directory. |
| `timezone` | `Local` | Time zone for daily and monthly quotas and reports. |
| `filter_model_list` | `true` | Show only allowed models. When enabled, all non-streaming responses pass through the plugin. Turning it off reduces overhead without disabling access checks. |
| `key_prefix` | `sk-cu-` | Prefix for new keys. The plugin only handles keys with this prefix. |
| `log_retention_days` | `30` | Days to keep individual request logs. Hourly totals are kept indefinitely. |
| `public_base_url` | Empty | CPA URL for users. Required in OMC to generate the usage link and setup instructions. |
| `currency_symbol` | `$` | Symbol displayed next to amounts. Enter prices in that currency. The plugin does not convert currencies. |
| `price_sync` | `true` | Sync official prices automatically when costs are tracked in US dollars (`$`, `US$` or `USD`). |
| `price_sync_hours` | `12` | Hours between price updates. |
| `price_proxy_url` | Empty | Proxy for price updates, e.g. `http://mihomo:7891`. Useful if the server cannot reach the sources directly. When empty, the plugin uses `HTTPS_PROXY` if set. |
| `price_litellm_url` / `price_openrouter_url` | Official URLs | Price sources. You can point these to mirrors. |

## How it works

| CPA plugin hook | Purpose |
|---|---|
| `frontend_auth` (non-exclusive) | Identifies plugin keys as `cpa-users/<userID>/<keyID>`. CPA handles other keys through its native authentication. |
| `request.intercept_before` | Uses CPA’s caller scope to find the user and check model access, quotas, concurrency and RPM. |
| `request.complete` | Releases the slot held by an active request. |
| `response.intercept_after` | Filters model lists using the key in the request headers. Leaves other responses unchanged. |
| `usage.handle` | Records token usage and updates quota counters. |
| `management.*` | Serves the management API (`/v0/management/cpa-users/...`, requires a management key), the admin page (`/v0/resource/plugins/cpa-users/ui`) and the usage page (`/v0/resource/plugins/cpa-users/me`). |
| `host.auth.models` | Reads the available models from CPA’s credentials. |

## Known limitations

- **Spending and token limits are soft limits.** The plugin checks them before each request. A request already in progress can exceed a limit, and several requests may start before the counters update. Set a concurrency limit for each user to reduce overshoot.
- **Costs are estimates, not charges.** The plugin uses your rates to track and limit usage. It does not collect payments or manage prepaid balances.
- **Failed requests count.** Requests that fail at the provider still count toward request limits and RPM. Token costs use the usage the provider reports.
- **Aliases:** Include the aliases users request in their allowed models. The plugin checks the names CPA supplies to the request hook. CPA decides which provider handles the alias. If an alias has no price, the plugin looks up the underlying model’s price. Manual prices take precedence.
- **Image generation:** Access to `/v1/images/*` requires an allowed entry containing `image` or the wildcard `*`. CPA’s Codex image workflow uses a text model such as `gpt-5.4-mini`. The plugin cannot see the image model in the tool arguments, so it can only allow or block image generation as a whole.
- **Token accounting:** The plugin normalizes cached and reasoning tokens across OpenAI, Claude and Gemini before calculating costs. Claude cache writes use the input rate. Usage recorded in v0.1.0 used the original provider counts, so recalculating those costs gives an estimate.
- **No dedicated provider accounts:** All users share CPA’s credential pool and routing policy.
- **Model lists require a header.** Sending a plugin key only as `?key=` returns HTTP 400 because CPA passes only the headers to the list filter. This restriction does not apply to generation requests.
- **Storage is local.** CPA nodes do not share the SQLite database.
- **Lost keys cannot be recovered.** Issue a replacement key.
- **Caller scope:** The plugin relies on CPA’s `sha256("cli-proxy-api:caller-scope:v1\0" + principal)` calculation. If CPA changes it, update `state.go` accordingly.
- **Remote management:** CPA’s `remote-management.allow-remote` controls direct management API access from CPAMC. OMC proxies these requests through its server.
- **Prebuilt libraries:** Available for Linux (amd64 and arm64, glibc 2.31 or later) and macOS (arm64 and amd64). Build from source for Windows and musl systems such as Alpine and OpenWrt.

## Releases

Update `version` in `registry.json` before pushing a `v*` tag. GitHub Actions runs the tests, builds the libraries and publishes a GitHub release in the plugin store’s format: `cpa-users_<version>_<os>_<arch>.zip` with `cpa-users.<ext>` at the archive root, plus `checksums.txt`.

## End-to-end tests

The `test/` directory contains a local OpenAI-compatible mock provider, a CPA test configuration and the end-to-end checks. The v0.2.0 suite passed all 41 checks on CPA v8.0.74. The current suite includes 44 checks.

Run these commands in an isolated test directory containing `cli-proxy-api`, the built plugin at `plugins/<os>/<arch>/cpa-users.*` and the `test/` directory. Wait for CPA to start before running the last command.

```bash
python3 test/mock_upstream.py 18400 &
./cli-proxy-api -config test/config.e2e.yaml -local-model &
python3 test/e2e.py
```

The suite expects an empty database. Before rerunning it, stop the test instance and remove `plugins/cpa-users.db*` **only from the test directory**.

To check the interface translations separately, run `node test/i18n.cjs` from the repository root.
