import Hero from '../components/Hero'
import Featured from '../components/Featured'
import Catalog from '../components/Catalog'
import Service from '../components/Service'
import Location from '../components/Location'
import Gallery from '../components/Gallery'

export default function StorePage({ query, setQuery }) {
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
