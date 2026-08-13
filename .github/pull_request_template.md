## What does this change?

<!-- A short summary of the change and the problem it solves. -->

## Why?

<!-- Context a reviewer needs that is not obvious from the diff. -->

## How was it tested?

<!-- Steps you took to verify this works. -->

## Checklist

- [ ] `npm run verify` passes
- [ ] No credentials, tokens or connection strings are included in the diff
- [ ] New API routes derive the acting user from the session, not request input
- [ ] Loading, empty and error states are handled for any new data fetching
