# hero-product-new

The Surface product **hero** with one part per row. It looks and behaves exactly like
[hero-product](../hero-product/README.md) with its `sans` option (Surface Laptop): Segoe Sans
headline, borderless frosted top pill, light scrim, and a background video that plays once (the
play/pause button restarts it). Only the authoring table differs, and there is no variant to pick.
A page that starts with this block gets the Surface product design.

## Authoring (Document Authoring)

Model: `standalone`

| Row | Content |
| --- | --- |
| 1. Media | A link to the desktop video, optionally a second link to the mobile video, and optionally a poster image |
| 2. Top pill | One link, shown as a pill at the top of the hero (a footnote `*` can be superscript) |
| 3. Text | Free rich text, any number of lines in any mix of headings, paragraphs and lists. Each line takes its style from its own level, wherever it is in the row: heading 1 is the product name, heading 2 the large display headline (both shown above the description), and every other line (headings 3-6, paragraphs, lists) is the description, in order, in the description style. None of it goes into the bottom pill |
| 4. Pill title | The bottom pill's title, e.g. the product name (shown on desktop only, like hero-product) |
| 5. Price | The price, e.g. `$1,199.99` |
| 6. Call to action | The button link; **bold** for the primary (white) button |

Rows are recognised by their content, so any row can be left out without shifting the others.
With no product name (heading 1) and no call to action, the hero uses hero-product's full-bleed
"image description" layout; as everywhere in this block, a heading 3 there looks like description text.

Video links can be `.mp4` / `.webm` / `.mov` files or Dynamic Media delivery URLs (see
hero-product). With two links the second plays on mobile; with one delivery URL, mobile gets
`?mode=smartcrop`.

## Supported variations

None: the block always has the look above. (hero-product's `sans` option is built in.)

The section style decides the look, as for hero-product: in a section styled `dark` the hero has the
Surface Laptop Ultra look instead (mono display headline, outlined top pill, 50% scrim, solid dark
play/pause button, looping video). The block library shows both, light and dark.

## How it works

The block maps its rows onto hero-product's layout and then runs hero-product's code
(`scripts/hero-product.js`); its stylesheet imports hero-product's. A change to hero-product's
design or behaviour applies to both blocks.

## Universal Editor fields

N/A (Document Authoring project)
