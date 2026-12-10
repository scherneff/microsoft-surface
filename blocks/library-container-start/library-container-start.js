/**
 * Block library marker: the Document Authoring Library panel groups everything up to
 * library-container-end (block and section metadata) into one sample. Hidden on the page.
 * @param {Element} block The library-container-start block
 */
export default function decorate(block) {
  const wrapper = block.closest('.library-container-start-wrapper');
  if (wrapper) wrapper.hidden = true;
  block.hidden = true;
}
