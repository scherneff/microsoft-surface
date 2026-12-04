/**
 * Block library marker: closes the sample library-container-start opened. Hidden on the page.
 * @param {Element} block The library-container-end block
 */
export default function decorate(block) {
  const wrapper = block.closest('.library-container-end-wrapper');
  if (wrapper) wrapper.hidden = true;
  block.hidden = true;
}
