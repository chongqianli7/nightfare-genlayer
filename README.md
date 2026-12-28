# Nightfare

**Games · GenLayer Studionet** · [Contract](contracts/main.py) · [Recorded transactions](evidence.json) · [Tests](test_rules.py)

Ivy moves along Dock – Hall – Club. You write a tiny noir story, trying to leave exactly five possible journeys after one line, two after two lines and one after three. Other readers can contest what a witness actually said. A player who wrote the testimony cannot decide their own objection.

## Playing a case

1. Choose **Open case** with an unused number from 1 to 9999. A file belongs to one wallet. The public example is for reading and review.
2. File one direct observation of Ivy per turn. Try “At nine in the evening I saw Ivy standing on the Dock.” Use 9, 10 and 11 PM once each in any order. Explicit absence excludes a station. Simply failing to spot Ivy is insufficient.
3. The diagram overlays every surviving path. Ivy stays or moves one stop per hour. Starting from 17 paths, the game awards up to four points each turn, losing one for each route away from that turn’s target, floored at zero. A contradiction earns zero for that turn and ends play. A single final path solves the case.
4. Share the URL with another reader or switch detectives. On a solved or unresolved case, open **Cross-examine a witness**. Pick a line and identify a specific unsupported inference, ambiguity or decoding error. New fictional facts do not count.

## What a referee can change

`open_case(number)` creates the map. `testify(key, revision, line)` checks the current log length and narrows it. Consensus fixes the hour, station and assertion, including distinctions such as hearsay versus firsthand observation. `cross_examine(key, index, objection)` uses a zero-based line index. Validators must agree on both a material defect and textual support. A sustained objection removes the restriction, zeroes that turn and replays the other turns at their original targets. The original log survives alongside the adjusted scores. One sustained review closes the case. Failed objections revert.

The trust problem is scoring a disputed reading of a public story. A route calculator cannot decide whether a negative statement really rules out a stop. An operator or privileged referee would otherwise control the score. Fiction only. The small map is deliberately solvable and this game offers no prizes or anti-collusion guarantees.

## Run locally

Use Node.js 22, npm and Python 3. From the repository root run `npm ci` followed by `npm start`. Open http://127.0.0.1:4270/ in the same browser tab. The app reads the public record below on startup. Create your own to write from scratch. Each numbered record has a shareable URL fragment.

The selector creates disposable signing accounts in tab session storage. Never fund them or enter secrets. Closing the tab can lose access. The browser estimates fees, submits to Studionet, persists the pending hash locally, waits for a decision and refreshes accepted state. Use **Check transaction** after a timeout. Stopping tracking cannot cancel a submitted write. Refresh before retrying. Accepted state may change before finalization.

## Check the deployment

- Contract `0xCfB9552a5e79509898f3333C92d78A5F59487DBE`
- Example key `0xa9986d11f823683ef9568a1050fed533c5ccbf14/1`
- Deployment `0x63a7e5eda31fb35c18b9c3d7be240412ee601f3fc2b34f899e492bccc23b3ca5`

Call `inspect_record(key)` and parse its JSON string. A missing record returns `{}`. Keys use the lowercase creator address, a slash and the decimal record number. [Evidence](evidence.json) includes the exact arguments, senders, finalized transaction hashes and successive example states at capture time. The three recorded observations reduce 17 journeys to 5, 2 and 1. The remaining path DDH earns 12 points.

## Consensus and tests

Each validator reads the untrusted prose and must supply an exact excerpt of at least four characters. The contract checks the excerpt locally and projects the reading onto ordered categorical fields before strict equality. Different excerpts can agree. A malformed reading or lack of agreement cannot authorize a fallback write. An excerpt checks provenance only. Models can still misinterpret ambiguity or follow adversarial wording. No external facts are verified.

Run `python -m unittest -v` with Python 3.11 or newer. The tests load the actual contract with an in-memory storage and VM substitute. Fixture readings isolate deterministic rules and failure paths. They do not simulate validator agreement. The recorded network executions are separate.
