# hero-product-new

The Surface product **hero** with one part per row. It looks and behaves exactly like
[hero-product](../hero-product/README.md) (same layout, design, animations, background video and
play/pause button); only the authoring table differs. A page that starts with this block gets the
Surface product design.

## Authoring (Document Authoring)

Model: `standalone`

| Row | Content |
| --- | --- |
| 1. Media | A link to the desktop video, optionally a second link to the mobile video, and optionally a poster image |
| 2. Top pill | One link, shown as a pill at the top of the hero (a footnote `*` can be superscript) |
| 3. Text | Free text: the product name (heading 1), the headline (heading 2) and the description (heading 3 or a paragraph) |
| 4. Pill title | The bottom pill's title, e.g. the product name (shown on desktop only, like hero-product) |
| 5. Price | The price, e.g. `$1,199.99` |
| 6. Call to action | The button link; **bold** for the primary (white) button |

Rows are recognised by their content, so any row can be left out without shifting the others.
With no product name (heading 1) and no call to action, the hero is a full-bleed "image description"
like hero-product's.

Video links can be `.mp4` / `.webm` / `.mov` files or Dynamic Media delivery URLs (see
hero-product). With two links the second plays on mobile; with one delivery URL, mobile gets
`?mode=smartcrop`.

## Supported variations

- `sans`: as hero-product's `sans` — Segoe Sans headline, borderless frosted top pill, lighter scrim,
  and a background video that plays once (the play/pause button restarts it).

## How it works

The block maps its rows onto hero-product's layout and then runs hero-product's code
(`scripts/hero-product.js`); its stylesheet imports hero-product's. A change to hero-product's
design or behaviour applies to both blocks.

## Universal Editor fields

N/A (Document Authoring project)
