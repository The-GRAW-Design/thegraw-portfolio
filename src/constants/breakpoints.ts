/**
 * The layout breakpoints of globals.css, for scripts. Touch screens held
 * upright (phones, tablets, an iPad Pro 1024 wide) take the mobile layout;
 * the desktop one starts at 1024px everywhere else.
 */
const UPRIGHT_TOUCH =
  "(hover: none) and (pointer: coarse) and (orientation: portrait)";

/** Desktop layout: the `lg` variant. */
export const DESKTOP_QUERY = `(width >= 64rem) and (not (${UPRIGHT_TOUCH}))`;

/** From here the mobile layout scales with the width (tablets): `sm`. */
export const TABLET_QUERY = "(width >= 40rem)";
