# LOCATION SAFETY CONTRACT (LL-F-002C §6)
Architected now because the future users are children. LOCATION_CAPABILITY is
OFF in this programme and was never requested.

ABSOLUTE INVARIANT
One child must never receive another child's precise live location.

FORBIDDEN EXPOSURE (ever): home, school, routine, precise movement history,
parent location, any public child-location map.

FUTURE ACTIVATION REQUIREMENTS (all mandatory before any location feature):
purpose-bound; parent-governed; minimum necessary; retention-limited;
fail-safe (failure mode = no location, never stale/leaked location).

The enforcement point is src/core/reality-bridge.js (SAFE_ZONE_POLICY is
frozen; requireCapability throws while status is not ON). Any future
activation is a Founder + independent-review decision, not a builder decision.
