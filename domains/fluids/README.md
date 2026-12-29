# Fluids (domain)

Part of the `satisfactory-modding` skill. Open this domain only when the mod changes how fluid moves: pipes, pumps, junctions, fluid buffers and their ports. Markers: no marker = verified in practice, **[source]** = read from SML or game code, not tested, **[?]** = uncertain. Replace the parts in `<...>` with your own.

| Topic | File |
|---|---|
| Pipe flow above 600 m³ a minute: `FFluidBox::FlowLimit`, box volume, the vanilla part that holds a run back, too much or too little volume | `domains/fluids/flow-limits.md` |
| A different fluid rule on each pipe port of a building: `UFGPipeConnectionComponent` as fluid integrant, `AddedPressure` | `domains/fluids/port-fluid-rules.md` |

New findings of this domain go to `learned/fluids.md`.
