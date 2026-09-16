# PLAYABLE LOOP — POSSESSION (LL-WORLD-FINAL-001 §008/§009)
**Verdict: YES.**

## The loop, as a child experiences it
**🧺 My things** at the start:

> Your paws are empty for now. Things come from what you do!

A child plants a sunfruit seed in the Health Garden. The garden is care-driven
and **once per session by design** — a plant grows across return visits. They
come back, water it, and watch: SPROUT → BUD → BLOOM. They harvest it, earn the
**garden_grower** badge, and:

> 🧺 You have: Garden Basket

**🐾 Carry the Garden Basket**

> A woven basket that smells faintly of sunfruit.

> 🧺 You have: Garden Basket · carrying the Garden Basket

## Possession belongs to the engine
`owned()` derives possession from BADGES THE CHILD EARNED. The client cannot mint
an item, and a battery asserts it contains no local item creation. Carrying an
unearned item: *"That is not yours to carry yet."* A non-holdable keepsake:
*"That one stays safe at home."* A sibling inherits nothing and cannot carry
another child's basket.

## No commerce, and it says so
`COMMERCE.status = 'OFF'` with the note *"no store, no currency, no randomized
acquisition, no real money. REAL_MONEY=OFF"*. A battery scans the child client
for buy/shop/coins/gems/purchase and requires none.

## The return path (§023)
This loop can only be completed by LEAVING AND COMING BACK — the garden's
anti-grind law makes that the honest route. The child ends their session, returns
as the same lion through the returning-profile path, and finds the plant further
along. **What the world remembers is the growth; what resets is the session.**
That continuity lives in the store, NOT in durable client persistence, which
remains NOT IMPLEMENTED.

## Mutation: 7/7 KILLED
remove possession from the world · carrying is never shown · an unowned item can
be carried · a non-holdable item becomes holdable · possession leaks across
children · items are granted without the badge · commerce is switched on.

One defect of my own was caught before the battery existed: I read `held()` as an
object with `item_id`, and the world told the child it was *"holding the
undefined"*. The resolution is now defensive and the battery asserts the item is
named.
