/** Paint of the doors in the street. The page behind a door has the same colour. */
const colours = ['#0e6b57', '#2b6379', '#a5651a', '#7b2f3f', '#33497d'];
export const doorColour = (index: number): string => colours[index % colours.length];
