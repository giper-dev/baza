namespace $ {
	
	/** Atomic transaction. */
	export class $giper_baza_mine_fs_yym_act extends $mol_object2 {
		
		constructor( public yym: $giper_baza_mine_fs_yym ) {
			super()
		}
		
		transaction!: $mol_file_transaction
		freed = false
		offsets_del = new WeakMap< ArrayBuffer, number >
		offsets_ins = new WeakMap< ArrayBuffer, number >
		
		/** Stores data and returns offset in file. */
		@ $mol_action
		save( ... data: [ ArrayBufferView< ArrayBuffer >, ... ArrayBufferView< ArrayBuffer >[] ] ) {
			
			let offset = this.offsets_ins.get( data[0].buffer )
			if( offset === undefined ) {
				
				offset = this.yym.offsets().get( data[0].buffer )
				if( offset !== undefined ) return offset
				
				let size = data.reduce( ( sum, buf )=> sum + buf.byteLength, 0 )
				size = Math.ceil( size / 8 ) * 8
				
				offset = this.yym.pool().acquire( size )
				this.offsets_ins.set( data[0].buffer, offset )
				this.yym.offsets().set( data[0].buffer, offset )
				
			}
			
			this.transaction.write({
				buffer: data,
				position: offset,
			})
			
			return offset
		}
		
		/** Marks slice of file as free. */
		@ $mol_action
		free( data: ArrayBufferView< ArrayBuffer >, size = data.byteLength ) {
			
			size = Math.ceil( size / 8 ) * 8
			
			let offset = this.offsets_del.get( data.buffer )
			if( offset === undefined ) {
				
				offset = this.yym.offsets().get( data.buffer )
				if( offset === undefined ) {
					return $mol_fail( new Error( 'Try to free non saved', { cause: { data, size } }, ))
				}
				
				this.offsets_del.set( data.buffer, offset )
				this.yym.pool().release( offset, size )
				this.freed = true
				this.yym.offsets().delete( data.buffer )
				
			}
			
			this.transaction.write({
				buffer: new Uint8Array( size ),
				position: offset,
			})
			
		}
		
	}
	
	/** Yin-Yan Mirrors Storage. */
	export class $giper_baza_mine_fs_yym extends $mol_object2 {

		/** Memory allocator. */
		@ $mol_mem
		pool( reset?: null ) {
			$mol_wire_solid()
			return new $mol_memory_pool
		}
		
		/** Offsets of stored buffers. */
		@ $mol_mem
		offsets( reset?: null ) {
			$mol_wire_solid()
			return new Map< ArrayBuffer, number >
		}
		
		constructor(
			/** Yin & Yan mirrors files. */
			readonly sides: [ $mol_file, $mol_file ],
		) {
			super()
		}
		
		destructor() {
			
			if( !this.sides[1].exists() ) return
			
			this.sides[1].open( 'write_only' ).flush()
			this.sides[0].exists( false )
			this.pool( null )
			this.offsets( null )
			
		} 
		
		/** Prepare mirrors to read. */
		@ $mol_mem
		@ $mol_action
		load_init() {
			const version = ( file: $mol_file )=> file.modified()?.valueOf() ?? 0
			if( version( this.sides[0] ) < version( this.sides[1] ) ) this.sides.reverse()
		}
		
		private check_tail = false

		/** Load whole data. */
		load() {
			this.load_init()
			try {
				const tx = this.sides[0].open( 'read_only' )
				const data = tx.read()
				tx.destructor()
				this.pool().acquire( Math.ceil( data.byteLength / 8 ) * 8 )
				this.check_tail = true
				return data
			} catch( error: any ) {
				if( error.code === 'ENOENT' ) return new Uint8Array()
				return $mol_fail_hidden( error )
			}
		}
		
		/** Safe writes to both mirrors. */
		atomic( task: ( act: $giper_baza_mine_fs_yym_act )=> void ) {
			
			this.save_init()
			
			const act = new $giper_baza_mine_fs_yym_act( this )
			let tail: number | null = null
			const write = ( first: boolean )=> {
				const tx = act.transaction = this.sides[1].open( 'create', 'write_only' )
				try {
					task( act )
					// Only the first pass changes the shared pool.
					if( first && ( act.freed || this.check_tail ) ) tail = this.pool().free_tail()
					if( tail !== null && tail >= 24 && tail < tx.stat().size ) tx.truncate( tail )
					if( first ) tx.flush()
				} finally {
					tx.destructor()
				}
			}

			write( true )
			this.sides.reverse()
			write( false )
			this.check_tail = false
			
		}
		
		/** Prepares mirrors to write. */
		@ $mol_mem
		save_init() {
			
			$mol_wire_solid()
			
			this.load_init()
			
			if( this.sides[1].exists() ) {
				$mol_wire_sync( this.$ ).$mol_log3_rise({
					place: this,
					message: 'Reset mirror',
					file: this.sides[1].path(),
				})
			}

			this.sides[0].clone( this.sides[1].path() )
			
		}
		
		empty() {
			this.load_init()
			return this.pool().empty()
		}
		
	}
	
	export class $giper_baza_mine_fs extends $giper_baza_mine_temp {
		
		@ $mol_mem 
		store() {
			$mol_wire_solid()
			const land = this.land()
			const area = land.area()
			
			const root = this.$.$mol_file.relative( '.baza' )
			let dir = root.resolve( land.str.slice( 0, 2 ) )
			if( area.str ) dir = dir.resolve( area.str.slice( -2 ) )
			
			dir.exists( true )
			
			return new $giper_baza_mine_fs_yym([
				dir.resolve( land.str + '.yin.baza' ),
				dir.resolve( land.str + '.yan.baza' ),
			])
			
		}
		
		@ $mol_mem
		store_init() {
			
			if( !this.store().empty() ) return
			
			const head = $giper_baza_pack.make([ [ this.land().str, new $giper_baza_pack_part ] ])
			this.store().atomic( side => side.save( head ) )
			
		}
		
		@ $mol_action
		override units_save( diff: $giper_baza_mine_diff ) {
			
			this.store_init()
			
			// Keep signatures and other small units ahead of large payloads in this batch.
			const small: $giper_baza_unit[] = []
			const large: $giper_baza_unit_sand[] = []
			for( const unit of diff.ins ) {
				if( unit instanceof $giper_baza_unit_sand && unit.big() ) large.push( unit )
				else small.push( unit )
			}

			this.store().atomic( side => {
				for( const unit of diff.del ) {
					if( unit instanceof $giper_baza_unit_sand && unit.big() ) {
						side.free( unit, unit.byteLength + unit.size() )
					} else {
						side.free( unit )
					}
				}
				
				for( const unit of small ) side.save( unit )
				for( const unit of large ) side.save( unit, unit.ball() )
				
			} )
			
			for( const unit of diff.ins ) {
				this.units_persisted.add( unit )
			}
			
		}
		
		@ $mol_action
		override units_load() {
			
			this.store().pool( null )
			
			const buf = this.store().load()
			if( !buf.length ) return []
			
			const pack = $giper_baza_pack.from( buf )
			
			const parts = new Map( pack.parts( this.store().offsets(), this.store().pool() ) )
			if( parts.size > 1 ) return $mol_fail( new Error( 'Wrong lands count', { cause: { count: parts.size } } ) )
			
			for( const [ land, part ] of parts ) {
				if( land !== this.land().str ) return $mol_fail( new Error( 'Unexpected land', { cause: { expected: this.land().str, existen: land } } ) )
				
				for( const unit of part.units ) {
					this.units_persisted.add( unit )
					// $giper_baza_unit_trusted_grant( unit )
				}
				
				return part.units
			}
			
			return []
		}
		
		destructor() {
			this.store().destructor()
		}
		
	}
	
}
