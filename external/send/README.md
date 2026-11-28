# send

Routes a command to the peer of the swarm its unique URI names and answers with what that peer answered.

## Signature

`send(exec, { uri, args })`: requested as `dispatch/send <unique URI>
<command>`. `uri` is the peer's unique URI as written, `swarm-1/peer-2`;
what follows it is a position in that peer.

## Arguments

The command, as typed: `<protocol>/<action> [<URI>] [<argument>...]`.
Required.

## Returns

What the command answered at that peer. The request waits for it: sent
on, as to a linked mrepo.

## Errors

- No unique URI: `missing argument: target`; one name only, or a name
  that is none: `not a unique URI`. No command: `missing argument:
  command`.
- No peer registered by it: `no peer of the swarm by that unique URI`.
- A peer on another machine: `not reachable yet`, with the machine.
- The peer in no swarm, or its rns not running: as its rns says it.
