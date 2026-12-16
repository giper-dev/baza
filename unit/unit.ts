namespace $ {
	
	/** Kind of Unit */
	export enum $giper_baza_unit_kind {
		
		/** Unit of data. */
		sand = $giper_baza_slot_kind.sand,
		
		/** Rights/Keys sharing. */
		gift = $giper_baza_slot_kind.gift,
		
		/** Sign for hash list. */
		seal = $giper_baza_slot_kind.seal,
		
		/** Public key. */
		pass = $giper_baza_slot_kind.pass,
		
	}
	
	export let $giper_baza_unit_trusted = new WeakSet< $giper_baza_unit_base >()
	
	export function $giper_baza_unit_trusted_grant( unit: $giper_baza_unit ) {
		if( unit instanceof $giper_baza_auth_pass ) return
		$giper_baza_unit_trusted.add( unit )
	}
	
	export function $giper_baza_unit_trusted_check( unit: $giper_baza_unit ) {
		if( unit instanceof $giper_baza_auth_pass ) return true
		return $giper_baza_unit_trusted.has( unit )
	}
	
	/** Full SHA-256 digest for integrity (32 bytes). */
	export async function $giper_baza_unit_digest( bin: ArrayBufferView< ArrayBuffer > ) {
		return new Uint8Array( await $mol_crypto_native.subtle.digest( 'SHA-256', bin ).catch( $mol_crypto_restack ) )
	}

	/** Full SHA-256 digests for many binaries at once. */
	export function $giper_baza_unit_digest_all( bins: readonly ArrayBufferView< ArrayBuffer >[] ) {
		return Promise.all( bins.map( bin => $giper_baza_unit_digest( bin ) ) )
	}

	export type $giper_baza_unit = $giper_baza_unit_base | $giper_baza_auth_pass
	
	/** Order units: lord / seal / gift / sand */
	export function $giper_baza_unit_sort( units: readonly $giper_baza_unit[] ) {
		
		const nodes = new Map< string, $giper_baza_unit >()
		const graph = new $mol_graph< $giper_baza_unit | null, number >()
		
		for( const unit of units ) {
			if( unit instanceof $giper_baza_auth_pass ) {
				nodes.set( unit.lord().str, unit )
			} else {
				if( unit instanceof $giper_baza_unit_sand && !unit.encoded() ) continue
				const self = unit.hash().str
				nodes.set( self, unit )
			}
		}
		
		for( const unit of units ) {
			if( unit instanceof $giper_baza_auth_pass ) continue
			
			unit.choose({
				gift: gift => {
					
					graph.link( gift, nodes.get( gift.lord().str ) ?? null, 1 ) // gift => lord
					graph.link( gift, null, 0 ) // gift -> every
					
					if( gift.lord().str === gift.mate().str ) return
					graph.link( nodes.get( gift.mate().str ) ?? null, gift, 1 ) // mate => gift
					
				},
				sand: sand => {
					
					graph.link( sand, nodes.get( sand.lord().str ) ?? null, 1 ) // sand => lord
					graph.link( sand, null, 1 ) // sand => every
					
				},
				seal: seal => {
					
					graph.link( seal, nodes.get( seal.lord().str ) ?? null, 0 ) // seal -> lord
					graph.link( seal, null, 0 ) // seal -> every
					
					for( const hash of seal.hash_list() ) {
						const node = nodes.get( hash.str )
						if( !node ) continue
						graph.link( node, seal, 1 ) // unit => seal
					}
					
				}
			})
			
		}
		
		graph.acyclic( e => e )
		
		return [ ... graph.sorted ].filter( Boolean ) as $giper_baza_unit[]

	}
	
	/** Minimal independent stable part of information. */
	export class $giper_baza_unit_base extends $mol_buffer {
		
		/**
		 * Compare Seals on timeline ( right - left )
		 * Priority: time > lord > tick
		 */
		static compare(
			left: $giper_baza_unit_base | undefined,
			right: $giper_baza_unit_base | undefined,
		) {
			
			if( !left && !right ) return 0
			if( !left ) return +1
			if( !right ) return -1
			
			return ( right.time() - left.time() )
				|| $giper_baza_link_compare( left.lord(), right.lord() )
				|| ( right.tick() - left.tick() )
			
		}
		
		static narrow( buf: ArrayBuffer ) {
			const kind = $giper_baza_unit_kind[ new $mol_buffer( buf ).uint8( 0 ) ] as keyof typeof $giper_baza_unit_kind
			const Type = {
				sand: $giper_baza_unit_sand,
				gift: $giper_baza_unit_gift,
				seal: $giper_baza_unit_seal,
				pass: $giper_baza_auth_pass,
			}[ kind ]
			return new Type( buf )
		}

		constructor(
			buffer: ArrayBuffer,
			byteOffset = 0,
			byteLength = buffer.byteLength,
		) {
			super( buffer, byteOffset, byteLength )
		}
		
		kind( next?: keyof typeof $giper_baza_unit_kind ): Exclude< keyof typeof $giper_baza_unit_kind, 'pass' > {
			
			const val = this.uint8( 0, next && $giper_baza_unit_kind[ next ] )
			
			const kind = $giper_baza_unit_kind[ val ] as Exclude< keyof typeof $giper_baza_unit_kind, 'pass' >
			if( kind ) return kind
			
			$mol_fail( new Error( `Unknown unit kind (${val})` ) )
		}
		
		choose< Res >( ways: {
			gift: ( unit: $giper_baza_unit_gift )=> Res,
			sand: ( unit: $giper_baza_unit_sand )=> Res,
			seal: ( unit: $giper_baza_unit_seal )=> Res,
		} ) {
			return ways[ this.kind() ]( this as any )
		}
		
		path(): string {
			throw new Error( 'Unimplemented' )
		}
		
		id6( offset: number, next?: $giper_baza_link ) {
			if( next === undefined ) {
				return $giper_baza_link.from_bin( new Uint8Array( this.buffer, this.byteOffset + offset, 6 ) )
			} else {
				const bin = next.toBin()
				if( bin.byteLength === 0 ) return next
				if( bin.byteLength !== 6 ) $mol_fail( new Error( `Wrong Link size (${ next })` ) )
				this.asArray().set( bin, this.byteOffset + offset )
				return next
			}
		}
		
		id12( offset: number, next?: $giper_baza_link ) {
			if( next === undefined ) {
				return $giper_baza_link.from_bin( new Uint8Array( this.buffer, this.byteOffset + offset, 12 ) )
			} else {
				const bin = next.toBin()
				if( bin.byteLength === 0 ) return next
				if( bin.byteLength !== 12 ) $mol_fail( new Error( `Wrong Link size (${ next })` ) )
				this.asArray().set( bin, this.byteOffset + offset )
				return next
			}
		}
		
		/** Seconds from UNIX epoch */
		time( next?: number ) {
			return this.uint32( 4, next )
		}
		
		moment() {
			return new $mol_time_moment( Number( this.time() * 1000 ) )
		}
		
		/** Step in transaction */
		tick( next?: number ) {
			return this.uint16( 2, next )
		}
		
		/** Monotonic Real+Logic Time */
		time_tick( next?: number ) {
			if( !next ) return this.tick() + this.time() * 2**16
			this.tick( next % 2**16 )
			this.time( Math.floor( next / 2**16 ) )
			return next
		}
		
		_lord = null as $giper_baza_link | null
		lord( next?: $giper_baza_link ) {
			if( next ) return this._lord = this.id12( 8, next )
			return this._lord ?? ( this._lord = this.id12( 8 ) )
		}
		
		/** Unique number for encryption */
		salt() {
			return new Uint8Array( this.buffer, this.byteOffset + 2, 16 ) /* tick(2), time(4), lord(10) */
		}
		
		_hash = null as null | $giper_baza_link
		hash( refresh?: null ) {
			if( this._hash && !refresh ) return this._hash
			return this._hash = $giper_baza_link.hash_bin( this.asArray() )
		}
		
		tier_min() {
			return $giper_baza_rank_tier.rule
		}
		
		encoded() {
			return true
		}
		
		_land = null as null | $giper_baza_land
		_alive = false
		
		dump() {
			return {}
		}
		
		[ Symbol.for( 'nodejs.util.inspect.custom' ) ]() {
			return this.inspect()
		}
		
		inspect() {
			const hash = $mol_term_color.cyan( '#' + this.hash().str )
			const lord = $mol_term_color.magenta( '@' + this.lord().str )
			const time = $mol_term_color.gray( $giper_baza_time_dump( this.time(), this.tick() ) )
			return `${lord} ${hash} ${time}`
		}
		
		toJSON() {
			return this.toString()
		}
		
		toString() {
			const hash = '#' + this.hash().str
			const lord = '@' + this.lord().str
			const time = $giper_baza_time_dump( this.time(), this.tick() )
			return `${lord} ${hash} ${time}`
		}
		
	}
	
}
