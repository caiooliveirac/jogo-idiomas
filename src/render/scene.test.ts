import { expect, it } from 'vitest'
import { Box3, Vector3 } from 'three'
import { strasbourg } from '../content/strasbourg.ts'
import { strasbourgMapa } from '../content/strasbourg-mapa.ts'
import { ORDERS } from '../content/encomendas/index.ts'
import { cityOrderProps } from '../core/encomendas.ts'
import { accordionCase, accordionCasePositions } from './scene.ts'

it('instancia um único estojo mesmo com prop e spot e não sobrepõe fachadas, Ill ou balcão', () => {
  const positions = accordionCasePositions(strasbourgMapa, strasbourg)
  expect(positions).toEqual([{ x: 12.5, z: 19.6 }])
  const prop = strasbourgMapa.props.find(p => p.kind === 'estojo')!
  expect(accordionCasePositions({ ...strasbourgMapa, props: [...strasbourgMapa.props, prop] }, strasbourg)).toEqual(positions)
  expect(accordionCasePositions({ ...strasbourgMapa, props: [] }, strasbourg)).toEqual(positions)
  const bounds = new Box3().setFromObject(accordionCase(positions[0].x, positions[0].z))
  expect(bounds.min.y).toBeCloseTo(0)
  expect(bounds.max.y).toBeLessThan(1.3)
  // A canaleta renderizada inclui borda de 0,75 m de largura.
  expect(bounds.max.z).toBeLessThan(21 - 0.75 / 2)
  for (const b of strasbourgMapa.boxes) {
    const footprint = new Box3(new Vector3(b.x - b.w / 2, 0, b.z - b.d / 2), new Vector3(b.x + b.w / 2, 30, b.z + b.d / 2))
    expect(bounds.intersectsBox(footprint)).toBe(false)
  }
  for (const p of cityOrderProps(ORDERS, strasbourg, strasbourgMapa)) {
    const counter = new Box3(new Vector3(p.renderAt.x - 1.1, 0, p.renderAt.z - 1.1), new Vector3(p.renderAt.x + 1.1, 2.2, p.renderAt.z + 1.1))
    expect(bounds.intersectsBox(counter)).toBe(false)
  }
})
