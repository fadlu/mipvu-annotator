# Where the poem lines come from

The `.jsonl` files in this folder are target lists for annotation. Each record
names one content word in one line of a poem and carries that line plus the
line before and after it, so an annotator can judge the word in context.

## Source

The poems are from **IndoPuisi**, obtained through **NusaCrowd**:

- Putra, I. F., et al. *IndoPuisi*. The dataset is published as
  [`ilhamfp/id_puisi`](https://huggingface.co/datasets/ilhamfp/id_puisi),
  curated by Ilham Firdausi Putra, and declares the **MIT License**.
- Cahyawijaya, S., et al. (2023). *NusaCrowd: Open Source Initiative for
  Indonesian NLP Resources.* Findings of ACL 2023.
  <https://aclanthology.org/2023.findings-acl.868>

The upstream dataset card states that the poems were collected from
`lokerpuisi.web.id`, a blog whose users submitted their own work, and that the
material is no longer on the original site. The card declares the MIT License
over the dataset but does not record a transfer of rights from the individual
poets, and names no copyright holder, so no verbatim copyright notice is
reproduced here. Anyone reusing these lines beyond research should go back to
the upstream dataset rather than treating this folder as the licence of record.

## What these files do and do not contain

Each record has only: `target_id`, `line_id`, `poem_id`, `title`, `idx`,
`token`, `upos`, `text`, `prev`, `next`.

They contain **no annotation**. No human label, no model prediction, no
committee vote and no agreement score appears in this folder. Which items were
selected reflects the sampling and queueing described in the accompanying
paper; how any of them were labelled does not appear here.

Sampling takes at most three targets per poem, so no poem is reproduced in
full, and the gold and training splits share no poem, line or target.

## The files

| File | Items | Task |
|------|------:|------|
| `practice_54.jsonl` | 54 | Calibration practice. Items the original panel split two–two; the adjudicated answers are held separately and are not in this repository. |
| `targets_gold_new500.jsonl` | 500 | Gold benchmark, the items added in round two. |
| `targets_gold_800.jsonl` | 800 | Gold benchmark, all items including the original 300. |
| `targets_correct_round2.jsonl` | 1,229 | Training-set corrections selected by committee disagreement and soft-vote entropy. |
