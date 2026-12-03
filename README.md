# MIPVU metaphor annotation tool

A single self-contained HTML page for token-level metaphor annotation of
Indonesian poetry under the MIPVU protocol. Used to collect the human gold
labels and the training-set corrections for an NLP term project at KFUPM.

Open it here: https://fadlu.github.io/mipvu-annotator/

## How it works

An annotator opens the page, types their name, and taps the task they were
asked to do. The target list loads from `data/`, so there is no file to send
or open. Progress is kept in the browser's own storage under a key derived
from the annotator's name and the task, so a session survives closing the tab
and two tasks under one name never overwrite each other. Pressing *Ekspor*
hands back one `.jsonl` line per labelled token.

Nothing an annotator does is uploaded. The page fetches its target list and
then talks to no server at all; the labels never leave the device until the
annotator exports them and sends the file on deliberately.

Opened as a local file instead of over the web, the task buttons are hidden,
because a page on `file://` cannot read a sibling file. A file input stands in
their place and the tool behaves as it always did — one page, both ways.

## Tasks

| Task | Items | Storage namespace | Export prefix |
|------|------:|-------------------|---------------|
| Gold benchmark, all items | 800 | *(default)* | `gold_` |
| Training corrections, round 2 | 1,229 | `correct::` | `corrected_` |

Only the two live tasks are offered. Rounds that are already under way on
sent-out files are not listed, so nobody can start one here and strand their
progress in a second place.

A hand-loaded file is still routed by its name, which covers any task not on
the list: a filename containing `correct`, `tiebreak` or `practice` takes that
task, anything else the gold benchmark.

## Data

`data/` holds the target lists and no annotation whatsoever — see
[`data/SOURCE.md`](data/SOURCE.md) for provenance, licensing and exactly what
each record contains. The poems are from IndoPuisi via NusaCrowd, published
under the MIT License.

## Exporting

Opened as a local file, *Ekspor* downloads the `.jsonl` directly. Served from
a page like GitHub Pages, the browser will not let the page download on its
own, so the host saves the file instead — and because its allowed extensions
do not include `.jsonl`, the file arrives as `..._.jsonl.txt`. Delete the
trailing `.txt` before sending it on.
