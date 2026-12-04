# Plan: Fix the dark carousel text on test3

## What's happening
- **Where test3 lives:** the page is at `/en-us/surface/test3`, directly in the surface folder.
- **Which folders get the design automatically:** only pages in `/en-us/surface/devices/` and `/en-us/hol/`, as chosen earlier. test3 isn't in either, so it has no Surface design.
- **Why the text is dark:** without the Surface design, the carousel-scroll block falls back to the regular site's dark text, even in a `light, dune` section.
- **What the Surface design does:** carousel-scroll text sits over video and is white, as on the Surface Laptop page. The dune background shows around the carousel.
- **Decision:** keep the folder rule as is, with no code change. test3 needs one of the fixes below.

## Options for test3
1. **Move it into a Surface folder:** for example `/en-us/surface/devices/test3`. It then gets the Surface design automatically.
2. **Add a template row:** add `template = surface-product` to the page's Metadata block and keep the page where it is.

Either option is a change in Document Authoring. You can make it yourself, or ask me in your next message, for example: "Add template = surface-product to /en-us/surface/test3 in DA and preview it".

## Checklist
- [ ] Check that the folder-rule code reached GitHub and the preview. It matters for option 1, and for any new pages in `devices/` or `hol/`.
- [ ] Make one change to test3: move it into `/en-us/surface/devices/` (or `/en-us/hol/`), or add `template = surface-product` to its metadata.
- [ ] Preview the page.
- [ ] Check test3 on the preview:
  - [ ] the page has the Surface design: Segoe Sans and the Surface stylesheet
  - [ ] the `light, dune` section has the dune background
  - [ ] the carousel-scroll headings and copy are white over the video
- [ ] If it moved, remove or update any links to the old `/en-us/surface/test3` address.

The checks and any change need Execute mode, and a change in Document Authoring also needs your explicit request.
