import { Injectable } from '@angular/core';
import * as mapboxgl from 'mapbox-gl';
import { environment } from 'src/environments/environment';
import { UserPhoto } from './photo.service';

type PhotoClickHandler = (filepath: string) => void;
type ClusterClickHandler = (clusterId: number, coordinates: [number, number], count: number) => void;

@Injectable({ providedIn: 'root' })
export class MapService {

  map: mapboxgl.Map | undefined;
  style = 'mapbox://styles/mapbox/streets-v11';

  private markers: { [id: string]: mapboxgl.Marker } = {};
  private markersOnScreen: { [id: string]: mapboxgl.Marker } = {};
  private spiderMarkers: mapboxgl.Marker[] = [];

  private onPhoto: PhotoClickHandler = () => {};
  private onCluster: ClusterClickHandler = () => {};

  initMap(container: string, lat: number, lng: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.map = new mapboxgl.Map({
        accessToken: environment.mapBox.accessToken,
        container,
        style: this.style,
        zoom: 13,
        center: [lng, lat],
      });

      this.map.on('load', () => {
        this.addUserMarker(lng, lat);
        resolve();
      });

      this.map.on('error', (err) => {
        reject(err);
      });
    });
  }

  // Petit point bleu pour la position de l'utilisateur
  private addUserMarker(lng: number, lat: number): void {
    const el = document.createElement('div');
    el.className = 'map-user-dot';
    new mapboxgl.Marker({ element: el }).setLngLat([lng, lat]).addTo(this.map!);
  }

  /**
   * Defi 3 : charge les photos geolocalisees sur la carte sous forme de
   * source clusterisee, puis synchronise des marqueurs HTML (miniatures).
   */
  renderPhotos(photos: UserPhoto[], onPhoto: PhotoClickHandler, onCluster: ClusterClickHandler): void {
    if (!this.map) return;
    this.onPhoto = onPhoto;
    this.onCluster = onCluster;

    const features = photos
      .filter(p => p.lat != null && p.lng != null)
      .map(p => ({
        type: 'Feature' as const,
        properties: { filepath: p.filepath, thumb: p.webviewPath },
        geometry: { type: 'Point' as const, coordinates: [p.lng!, p.lat!] },
      }));

    const data: any = { type: 'FeatureCollection', features };
    const existing = this.map.getSource('photos') as mapboxgl.GeoJSONSource | undefined;

    if (existing) {
      existing.setData(data);
      this.updateMarkers();
      return;
    }

    this.map.addSource('photos', {
      type: 'geojson',
      data,
      cluster: true,
      clusterRadius: 60,
      clusterMaxZoom: 18,
    });

    // Couche transparente : force le rendu/chargement de la source pour
    // pouvoir interroger ses features (clusters) en HTML.
    this.map.addLayer({
      id: 'photos-src',
      type: 'circle',
      source: 'photos',
      paint: { 'circle-radius': 0, 'circle-opacity': 0 },
    });

    this.map.on('render', () => {
      if (!this.map!.isSourceLoaded('photos')) return;
      this.updateMarkers();
    });
  }

  private updateMarkers(): void {
    if (!this.map) return;
    const newMarkers: { [id: string]: mapboxgl.Marker } = {};
    const features = this.map.querySourceFeatures('photos');

    for (const f of features) {
      const feature: any = f;
      const geom = feature.geometry;
      const coords = geom.coordinates as [number, number];
      const props: any = feature.properties;

      let id: string;
      if (props.cluster) {
        id = 'cluster-' + props.cluster_id;
      } else {
        id = 'photo-' + props.filepath;
      }

      let marker = this.markers[id];
      if (!marker) {
        const el = props.cluster
          ? this.createClusterElement(props, coords)
          : this.createPhotoElement(props.thumb, props.filepath);
        marker = new mapboxgl.Marker({ element: el }).setLngLat(coords);
        this.markers[id] = marker;
      }
      newMarkers[id] = marker;
      if (!this.markersOnScreen[id]) {
        marker.addTo(this.map);
      }
    }

    for (const id in this.markersOnScreen) {
      if (!newMarkers[id]) {
        this.markersOnScreen[id].remove();
      }
    }
    this.markersOnScreen = newMarkers;
  }

  private createPhotoElement(thumb: string, filepath: string): HTMLElement {
    const el = document.createElement('div');
    el.className = 'map-photo';
    el.style.backgroundImage = `url(${thumb})`;
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onPhoto(filepath);
    });
    return el;
  }

  private createClusterElement(props: any, coords: [number, number]): HTMLElement {
    const count: number = props.point_count;
    const el = document.createElement('div');
    el.className = 'map-cluster';

    const badge = document.createElement('span');
    badge.className = 'map-cluster-badge';
    badge.textContent = count > 99 ? '99+' : String(count); // Defi 3 : cap 99+
    el.appendChild(badge);

    // Miniature de la 1ere photo du cluster
    const source: any = this.map!.getSource('photos');
    source.getClusterLeaves(props.cluster_id, 1, 0, (err: any, leaves: any[]) => {
      if (!err && leaves && leaves[0]) {
        el.style.backgroundImage = `url(${leaves[0].properties.thumb})`;
      }
    });

    el.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onCluster(props.cluster_id, coords, count);
    });
    return el;
  }

  // Recupere toutes les photos d'un cluster (callback)
  getClusterLeaves(clusterId: number, count: number): Promise<string[]> {
    return new Promise((resolve) => {
      const source: any = this.map!.getSource('photos');
      source.getClusterLeaves(clusterId, count, 0, (err: any, leaves: any[]) => {
        if (err || !leaves) return resolve([]);
        resolve(leaves.map((l) => l.properties.filepath));
      });
    });
  }

  /**
   * Defi 3 : "ecarter" (spiderfy) quelques photos autour du point du cluster.
   */
  spiderfy(center: [number, number], photos: UserPhoto[], onPhoto: PhotoClickHandler): void {
    if (!this.map) return;
    this.clearSpider();
    const n = photos.length;
    const radius = 70; // px
    const centerPoint = this.map.project(center);

    photos.forEach((p, i) => {
      const angle = (2 * Math.PI * i) / n;
      const x = centerPoint.x + radius * Math.cos(angle);
      const y = centerPoint.y + radius * Math.sin(angle);
      const lngLat = this.map!.unproject([x, y]);
      const el = this.createPhotoElement(p.webviewPath, p.filepath);
      el.classList.add('spider');
      const marker = new mapboxgl.Marker({ element: el }).setLngLat(lngLat).addTo(this.map!);
      this.spiderMarkers.push(marker);
    });

    this.map.once('movestart', () => this.clearSpider());
  }

  clearSpider(): void {
    this.spiderMarkers.forEach((m) => m.remove());
    this.spiderMarkers = [];
  }

  destroy(): void {
    this.clearSpider();
    for (const id in this.markersOnScreen) {
      this.markersOnScreen[id].remove();
    }
    this.markers = {};
    this.markersOnScreen = {};
    this.map?.remove();
    this.map = undefined;
  }
}
