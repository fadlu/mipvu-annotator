# MIPVU metaphor annotation tool

A single self-contained HTML page for token-level metaphor annotation of
Indonesian poetry under the MIPVU protocol. Used to collect the human gold
labels and the training-set corrections for an NLP term project at KFUPM.

Open it here: https://fadlu.github.io/mipvu-annotator/

## How it works

The page holds no data. An annotator opens it, types their name, and loads a
`.jsonl` file of target tokens that is sent to them separately. Progress is
kept in the browser's own storage under a key derived from the annotator's
name and the task, so a session survives closing the tab. Pressing *Ekspor*
hands back one `.jsonl` line per labelled token.

Nothing is uploaded. The page makes no network requests of any kind, which is
why it works equally well saved to a phone and opened offline.

## Tasks

The filename decides the task, so one annotator can do several without their
sessions colliding:

| Filename contains | Task                        | Export prefix |
|-------------------|-----------------------------|---------------|
| `correct`         | training-set corrections    | `corrected_`  |
| `tiebreak`        | tie-breaking round          | `gold_`       |
| anything else     | gold benchmark              | `gold_`       |

## Exporting

Opened as a local file, *Ekspor* downloads the `.jsonl` directly. Served from
a page like GitHub Pages, the browser will not let the page download on its
own, so the host saves the file instead — and because its allowed extensions
do not include `.jsonl`, the file arrives as `..._.jsonl.txt`. Delete the
trailing `.txt` before sending it on.
