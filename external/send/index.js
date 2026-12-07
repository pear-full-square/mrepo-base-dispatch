// send: dispatch/send <unique URI> <command>, a command routed to the peer
// of the swarm its unique URI names, resolved by rns; delivered into its
// inbox folder where it lives on this machine (README.md beside it).
import os from 'bare-os'
import { relative } from 'bare-path'
import { segmented, joined, within } from 'mycelium-uri'
import { lookup } from 'mrepo-base-rns'

const NAME = /^[a-z][a-z0-9-]*$/

// (swarm: the swarm as this peer's lookup db has it, { resolve(uri) }: the
// peer's rns; a test's in its place. machine: this machine's name)
export async function send (exec, { uri, args = [] }, { swarm = null, machine = os.hostname() } = {}) {
  const dir = exec.runtime.dir
  if (!dir) throw new Error('no directory in the context')
  const written = within('main', joined(segmented(uri ?? [])))
  if (!written || written === '.') throw new Error('missing argument: target (a peer\'s unique URI: <swarm>/<peer>)')
  if (!args.length) throw new Error('missing argument: command')
  const names = written.split('/')
  if (names.length < 2 || !names.every(n => NAME.test(n))) throw new Error(`not a unique URI: ${written} (<swarm>/<peer>)`)
  const rns = swarm ?? lookup(dir)
  // The peer it names: the shortest path there that is registered (no
  // unique URI is a prefix of another's); what follows it, a position in
  // that peer, the command goes on to.
  let peer = null
  let rest = ''
  for (let i = 2; i <= names.length && !peer; i++) {
    // catch: not registered by that path: the next longer one; anything else thrown on
    try { peer = await rns.resolve(names.slice(0, i).join('/')); rest = names.slice(i).join('/') } catch (err) { if (!/^not registered/.test(err.message)) throw err }
  }
  if (!peer) throw new Error(`no peer of the swarm by that unique URI: ${written} (rns/status says who is registered)`)
  const command = rest ? ['haicc', rest, ...args] : args
  exec.log('verbose', 'resolved', { uri: peer.uri, machine: peer.machine, state: peer.state, rest: rest || null })
  // this peer itself: executed here
  if (peer.uri === exec.runtime.uri) {
    exec.log('info', 'dispatched', { to: peer.uri, how: 'here' })
    return exec.run(command)
  }
  // The route: on this machine the folder drop, into its inbox, its answer
  // from its outbox; the master is not on it. Another machine: not built.
  if (peer.machine !== machine) throw new Error(`not reachable yet: ${peer.uri} lives on ${peer.machine} (the route to another machine is not built)`)
  exec.log('info', 'dispatched', { to: peer.uri, how: 'folder', state: peer.state })
  return exec.forward({ at: written, mrepo: peer.uri, folder: relative(dir, peer.folder), dir: peer.folder }, command)
}
