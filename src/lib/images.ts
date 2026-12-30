/** Turns a file name from the content files into its final URL. */
const projectFiles = import.meta.glob<string>('../assets/images/projects/*', { eager: true, query: '?url', import: 'default' });
const certificateFiles = import.meta.glob<string>('../assets/images/certificates/*', { eager: true, query: '?url', import: 'default' });

export const projectImage = (file = ''): string | undefined => projectFiles[`../assets/images/projects/${file}`];
export const certificateImage = (id: string): string | undefined => certificateFiles[`../assets/images/certificates/${id}.webp`];
