namespace $ {
	
	export class $giper_baza_app_stat extends $giper_baza_dict.with({
		
		Uptime: $giper_baza_atom_dura,
		
		Masters: $giper_baza_atom.of( $mol_schema_list( $mol_schema_string ) ),
		Slaves: $giper_baza_atom.of( $mol_schema_list( $mol_schema_string ) ),
		
		Series: $giper_baza_atom.of( $mol_schema_dict([ $mol_schema_string, $mol_schema_list( $mol_schema_float ) ]) ),
		
	}) {

		@ $mol_mem
		series( next?: Record< string, readonly number[] > ) {
			return this.Series( next && null )?.val( next ) ?? {}
		}
		
		@ $mol_mem
		series_draft( next?: Record< string, readonly number[] > ) {
			return next ?? this.series()
		}
		
		@ $mol_mem_key
		Ranges( name: string ) {
			return $giper_baza_stat_ranges.make({
				series_val: ( key: string, next?: readonly number[] )=> {
					const id = `${ name }_${ key }`
					if( next ) this.series_draft({ ... this.series_draft(), [ id ]: next })
					return this.series_draft()[ id ] ?? null
				},
			})
		}
		
		@ $mol_mem
		freshness() {
			
			const last = this.last_change()
			if( !last ) return null
			
			const range = new $mol_time_interval({
				start: last,
				end: new $mol_time_moment( this.$.$mol_state_time.now( 1000 ) ),
			})
			
			return range.duration.count( 'PT1s' )
		}
		
		@ $mol_mem
		uptime( next?: $mol_time_duration ) {
			return this.Uptime( next )?.val( next ) ?? new $mol_time_duration( 0 )
		}
		
		@ $mol_mem
		masters( next?: string[] ) {
			return this.Masters( next )?.val( next ) ?? []
		}
		
		@ $mol_mem
		slaves( next?: string[] ) {
			return this.Slaves( next )?.val( next ) ?? []
		}
		
		@ $mol_mem
		errors( next = 1 ) {
			return next
		}

		@ $mol_mem
		init() {
			let handler: $mol_report_handler_type = ()=> this.errors( this.errors() + 1 )
			$mol_report_handler_all.add( handler )
			return { destructor: ()=> $mol_report_handler_all.delete( handler ) }
		}
		
		@ $mol_mem
		tick() {
			
			this.init()
			
			if( this.$.$giper_baza_log() ) {
				this.$.$mol_log3_warn({
					place: this,
					message: 'Stat disabled due logging',
					hint: 'Disable $giper_baza_log to start monitoring'
				})
				return
			}
			
			this.$.$mol_state_time.now( 1000 )
			
			const yard = this.$.$giper_baza_glob.yard()
			
			this.uptime( new $mol_time_duration({ second: Math.floor( process.uptime() ) }).normal )
			
			this.masters( [ ... yard.masters() ].map( port => port.address() + ' ' + port.origin() ) )
			this.slaves( [ ... yard.slaves ].map( port => port.address() + ' ' + port.origin() ) )
			
			const res = process.resourceUsage()
			const lands_alive = yard.lands_alive()
			const lands_persist = lands_alive.filter( land => land.persisted() )
			
			const integrals: Record< string, number > = {
				Cpu_user: Math.ceil( res.userCPUTime / 1e4 ), // %
				Cpu_system: Math.ceil( res.systemCPUTime / 1e4 ), // %
				Fs_reads: res.fsRead,
				Fs_writes: res.fsWrite,
				Errors: this.errors(),
			}
			const instants: Record< string, number > = {
				Mem_used: Math.ceil( ( res.maxRSS - res.sharedMemorySize ) / 1024 ), // MB
				Mem_free: Math.floor( $node.os.freemem() / 1024 / 1024 ), // MB
				Fs_used: Math.floor( $mol_storage.used() / 1024 / 1024 ), // MB
				Fs_free: Math.floor( $mol_storage.free() / 1024 / 1024 ), // MB
				Port_masters: yard.masters().length,
				Port_slaves: yard.slaves.size,
				Land_alive: lands_alive.length,
				Land_ghost: lands_alive.length - lands_persist.length,
			}
			
			for( const name in integrals ) this.Ranges( name ).tick_integral( integrals[ name ] )
			for( const name in instants ) this.Ranges( name ).tick_instant( instants[ name ] )
			
			this.series( this.series_draft() )
			
		}
		
	}
	
}
