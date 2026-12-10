import { useEffect } from 'react'
import Hero from '../components/Hero'
import Featured from '../components/Featured'
import Catalog from '../components/Catalog'
import Service from '../components/Service'
import Location from '../components/Location'
import Gallery from '../components/Gallery'

export default function StorePage({ query, setQuery }) {
  useEffect(() => { document.title = 'Jack Game 2 · Tecnología, Gaming y Servicio Técnico en Paso de los Toros' }, [])
  return (
    <main id="contenido">
      <Hero />
      {!query && <Featured />}
      <Catalog query={query} setQuery={setQuery} />
      <Service />
      <Gallery />
      <Location />
    </main>
  )
}
