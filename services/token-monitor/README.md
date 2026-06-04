# @vigilith/service-token-monitor

Contract for observing API quota, credit, or token balances without exposing
provider credentials.

Implementations should report only the minimum account reference and balance
needed for alerts. They must never return, log, or persist API secrets. This
package currently contains contracts only.
