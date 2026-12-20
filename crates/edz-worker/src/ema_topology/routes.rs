//! Trace candidate polylines through complete junctions only. A junction's
//! links prescribe individual pairs of arms, not a clique. Never traverse a
//! device, a potential bridge or a transfer rule to extend a route.
use super::{Dir, End, Segment, Topology};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet};

#[derive(Serialize)]
pub(super) struct Route {
    // Pin indices in ascending order, not an electrical flow direction.
    from: usize,
    to: usize,
    segments: Vec<usize>,
}

#[derive(Serialize)]
#[serde(rename_all = "lowercase")]
enum Reason {
    Open,
    Cycle,
    Ambiguous,
    Limit,
}

#[derive(Serialize)]
pub(super) struct Untraced {
    reason: Reason,
    segments: Vec<usize>,
}

#[derive(Clone, Copy)]
struct Leg {
    arm: Dir,
    segment: usize,
    next: End,
}

type Adjacent = BTreeMap<End, Vec<Leg>>;

pub(super) fn trace(graph: &mut Topology<'_>) {
    let mut edges = Adjacent::new();
    for (segment, &Segment(a, b, dir)) in graph.candidates.iter().enumerate() {
        edges.entry(a).or_default().push(Leg {
            arm: dir,
            segment,
            next: b,
        });
        edges.entry(b).or_default().push(Leg {
            arm: dir.opposite(),
            segment,
            next: a,
        });
    }
    // Validate each component separately. A cut branch must not turn a tee
    // into a corner or suppress an unrelated pair elsewhere on the page.
    let mut seen = BTreeSet::new();
    for &start in edges.keys() {
        if !seen.insert(start) {
            continue;
        }
        let mut stack = vec![start];
        let mut nodes = Vec::new();
        let mut segments = Vec::new();
        while let Some(at) = stack.pop() {
            nodes.push(at);
            for leg in &edges[&at] {
                if at < leg.next {
                    segments.push(leg.segment);
                }
                if seen.insert(leg.next) {
                    stack.push(leg.next);
                }
            }
        }
        match component(graph, &edges, &nodes, segments.len()) {
            Ok(routes) => graph.routes.extend(routes),
            Err(reason) => {
                segments.sort_unstable();
                graph.untraced.push(Untraced { reason, segments });
            }
        }
    }
}

// Sweep emits at most one edge per arm, and only for facing ends. Validate
// the remaining condition: every arm of every junction must be occupied.
fn component(
    graph: &Topology<'_>,
    edges: &Adjacent,
    nodes: &[End],
    segment_count: usize,
) -> Result<Vec<Route>, Reason> {
    if segment_count >= nodes.len() {
        return Err(Reason::Cycle);
    }
    let mut pins = Vec::new();
    for &node in nodes {
        match node {
            End::Pin(i) => pins.push(i),
            End::Junction(i) => {
                let present = |d| edges[&node].iter().any(|leg| leg.arm == d);
                if graph.junction_links[i]
                    .iter()
                    .any(|&(a, b)| !present(a) || !present(b))
                {
                    return Err(Reason::Open);
                }
            }
        }
    }

    // Acyclic components admit simple paths. Walk in both directions to
    // honour either end of each link, but record each pair only once. Limit
    // total work and serialized path length on adversarial chains of tees.
    pins.sort_unstable();
    let mut budget = 8 * segment_count;
    let mut routes = Vec::new();
    let mut path = Vec::new();
    let mut stack = Vec::new();
    for &from in &pins {
        stack.push((edges[&End::Pin(from)][0], 0));
        while let Some((leg, depth)) = stack.pop() {
            budget = budget.checked_sub(1).ok_or(Reason::Limit)?;
            path.truncate(depth);
            path.push(leg.segment);
            match leg.next {
                End::Pin(to) => {
                    if from >= to {
                        continue;
                    }
                    if graph.ports[from].object == graph.ports[to].object {
                        return Err(Reason::Ambiguous);
                    }
                    routes.push(Route {
                        from,
                        to,
                        segments: path.clone(),
                    });
                    // Facing tee sources can prescribe a loop of terminal
                    // pairs even when the drawn segments themselves form a tree.
                    if routes.len() >= pins.len() {
                        return Err(Reason::Ambiguous);
                    }
                }
                End::Junction(i) => {
                    let incoming = leg.arm.opposite();
                    for &(a, b) in graph.junction_links[i].iter().rev() {
                        let out = if a == incoming {
                            b
                        } else if b == incoming {
                            a
                        } else {
                            continue;
                        };
                        let next = edges[&leg.next]
                            .iter()
                            .find(|l| l.arm == out)
                            .ok_or(Reason::Open)?;
                        stack.push((*next, path.len()));
                    }
                }
            }
        }
    }
    if routes.len() + 1 != pins.len() {
        return Err(Reason::Ambiguous);
    }
    Ok(routes)
}

#[cfg(test)]
mod tests {
    use super::super::Port;
    use super::*;
    use serde_json::json;
    use Dir::*;
    use End::{Junction as J, Pin as P};

    fn port(object: &str, direction: Dir) -> Port<'_> {
        Port {
            object,
            slot: 1,
            direction,
        }
    }

    #[test]
    fn closed_loop_is_quarantined_but_independent_line_survives() {
        let mut g = Topology {
            ports: vec![port("A", Right), port("B", Left)],
            junction_links: vec![
                vec![(Down, Right)],
                vec![(Down, Left)],
                vec![(Up, Left)],
                vec![(Up, Right)],
            ],
            candidates: vec![
                Segment(J(0), J(1), Right),
                Segment(J(1), J(2), Down),
                Segment(P(1), P(0), Left),
                Segment(J(3), J(2), Right),
                Segment(J(0), J(3), Down),
            ],
            ..Default::default()
        };
        trace(&mut g);
        assert_eq!(json!(g.routes), json!([{"from":0,"to":1,"segments":[2]}]));
        assert_eq!(
            json!(g.untraced),
            json!([{"reason":"cycle","segments":[0,1,3,4]}])
        );
    }

    #[test]
    fn facing_sources_create_an_ambiguous_pair_loop() {
        let mut g = Topology {
            ports: vec![
                port("A", Down),
                port("B", Up),
                port("C", Down),
                port("D", Up),
            ],
            junction_links: vec![
                vec![(Right, Up), (Right, Down)],
                vec![(Left, Up), (Left, Down)],
            ],
            candidates: vec![
                Segment(P(0), J(0), Down),
                Segment(J(0), P(1), Down),
                Segment(J(0), J(1), Right),
                Segment(P(2), J(1), Down),
                Segment(J(1), P(3), Down),
            ],
            ..Default::default()
        };
        trace(&mut g);
        assert!(g.routes.is_empty());
        assert_eq!(json!(g.untraced)[0]["reason"], "ambiguous");
        // Change one source. A branched path passes through both junctions.
        g.untraced.clear();
        g.junction_links[1] = vec![(Down, Left), (Down, Up)];
        trace(&mut g);
        assert_eq!(
            json!(g.routes),
            json!([
                {"from":0,"to":3,"segments":[0,2,4]},
                {"from":1,"to":3,"segments":[1,2,4]},
                {"from":2,"to":3,"segments":[3,4]}
            ])
        );
    }

    #[test]
    fn different_slots_of_one_object_cannot_be_shortcut_through_a_corner() {
        let mut g = Topology {
            ports: vec![
                port("same", Up),
                Port {
                    slot: 2,
                    ..port("same", Left)
                },
            ],
            junction_links: vec![vec![(Down, Right)]],
            candidates: vec![Segment(J(0), P(0), Down), Segment(J(0), P(1), Right)],
            ..Default::default()
        };
        trace(&mut g);
        assert!(g.routes.is_empty());
        assert_eq!(json!(g.untraced)[0]["reason"], "ambiguous");
    }
}
