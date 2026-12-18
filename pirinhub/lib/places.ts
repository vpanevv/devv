/** Optional provider boundary. The directory uses only manually entered links.
 * Review EEA terms, attribution and display requirements before implementing a provider.
 */
export interface PlacesKitProvider {
  mount(target: HTMLElement, placeId: string): () => void;
}
export const placesKit: PlacesKitProvider | null = null;
