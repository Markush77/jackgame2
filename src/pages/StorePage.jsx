import { useEffect, useState } from 'react'
import CategoryBar from '../components/CategoryBar'
import Hero from '../components/Hero'
import PromoSlider from '../components/PromoSlider'
import Featured from '../components/Featured'
import Catalog from '../components/Catalog'
import Service from '../components/Service'
import Location from '../components/Location'
import Gallery from '../components/Gallery'

export default function StorePage({ query, setQuery }) {
  useEffect(() => { document.title = 'Jack Game 2 · Tecnología, Gaming y Servicio Técnico en Paso de los Toros' }, [])
  const [cat, setCat] = useState(null)
  // buscar desde el encabezado busca en toda la tienda, no dentro de la categoría elegida antes
  useEffect(() => { if (query) setCat(null) }, [query])
  return (
    <main id="contenido">
      <CategoryBar cat={cat} setCat={setCat} />
      {!query && <PromoSlider />}
      <Hero />
      {!query && <Featured />}
      <Catalog query={query} setQuery={setQuery} cat={cat} setCat={setCat} />
      <Service />
      <Gallery />
      <Location />
    </main>
  )
}
