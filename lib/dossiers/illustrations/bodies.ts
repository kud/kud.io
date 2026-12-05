// @ts-nocheck
// How a scene says what is in it, for the continuity check (continuity.ts) that runs before any render. A scene
// names its solid things once, when it builds them, and returns a few facts beside `update`:
//
//   body(group, "collector", "person")            the group and everything under it is one solid, with a name
//   return { update, check: { contacts, cuts, events, free, subjects, people, anchors } }
//
//   contacts  [{ of: [idA, idB], from?, to?, inside? }]   two bodies that may touch (a grip's depth) while the
//             clip time is in from..to; with inside: true, one may be wholly within the other
//   cuts      [t]                                         camera cuts: nothing is compared across one
//   events    [{ id, at }]                                a body that appears or vanishes at `at` by design
//   free      [[id, from, to]]                            a body in flight (thrown, falling): needs no support
//   subjects  [[ids], [ids], [ids], [ids]]                the moving part of each step: must stay in frame
//   people    [[ids], ...]                                the people each step is about: must stay unhidden
//   anchors   { anchorKey: bodyId | null }                the body each callout anchor sits on (null: a place)
//
// Everything a scene does not name is the "scenery": one static body the named ones must not walk through.
// Nothing here draws, lights or moves anything; it only labels, so it runs in the render page and in Node alike.

// kind: "person" | "container" | "bag" | "vehicle" | "part" | "prop"
//   person, container, bag, vehicle   are tested against every other body: they must not pass through anything
//   part, prop                        are solids the others meet (a lifter, a door leaf, a stack of tables)
//   a person or a container as a whole may travel at 4 m/s, a vehicle at 20, unless opts.speed says otherwise
// opts.speed    the most this body and its parts may move, metres a second (a plan drawn at a compressed scale)
// opts.rests    false for a body that hangs or floats by design and needs no support under it
export const body = (object, id, kind, opts = {}) => {
  object.userData.body = { id, kind, ...opts }
  return object
}

// A mesh the check must not treat as solid: a box drawn round a void (a doorway's dark interior, a hopper's
// cavity, a pit), or a pane somebody is seen through.
export const hollow = (object) => {
  object.traverse((o) => { o.userData.hollow = true })
  return object
}
// A pane that does not hide what is behind it (glass somebody is seen through).
export const clear = (object) => {
  object.traverse((o) => { o.userData.clear = true; o.userData.hollow = true })
  return object
}
