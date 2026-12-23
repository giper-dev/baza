namespace $ {
	
	export class $giper_baza_app_stat extends $giper_baza_dict.with({
		
		Uptime: $giper_baza_atom_dura,
		
		Masters: $giper_baza_atom.of( $mol_schema_list( $mol_schema_string ) ),
		Slaves: $giper_baza_atom.of( $mol_schema_list( $mol_schema_string ) ),
		
		Ranges: $giper_baza_atom.of( $mol_schema_dict([ $mol_schema_string, $mol_schema_list( $mol_schema_float ) ]) ),
		
	}) {

		@ $mol_mem
		ranges( next?: Record< string, readonly number[] > ) {
			return this.Ranges( next && null )?.val( next ) ?? {}
		}
		
		@ $mol_mem
		ranges_draft( next?: Record< string, readonly number[] > ) {
			return next ?? this.ranges()
		}
		
		@ $mol_mem_key
		range( name: string ) {
			return $giper_baza_stat_ranges.make({
				series_val: ( key: string, next?: readonly number[] )=> {
					const id = `${ name }_${ key }`
					if( next ) this.ranges_draft({ ... this.ranges_draft(), [ id ]: next })
					return this.ranges_draft()[ id ] ?? null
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
		init() {
			this.range( 'Errors' ).tick_instant( 1 ) // restarts as errors
			let handler: $mol_report_handler_type = ()=> this.range( 'Errors' ).tick_instant( 1 )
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
			
			const integrals = {
				Cpu_user: Math.ceil( res.userCPUTime / 1e4 ), // %
				Cpu_system: Math.ceil( res.systemCPUTime / 1e4 ), // %
				Fs_reads: res.fsRead,
				Fs_writes: res.fsWrite,
			}
			const instants = {
				Mem_used: Math.ceil( ( res.maxRSS - res.sharedMemorySize ) / 1024 ), // MB
				Mem_free: Math.floor( $node.os.freemem() / 1024 / 1024 ), // MB
				Fs_used: Math.floor( $mol_storage.used() / 1024 / 1024 ), // MB
				Fs_free: Math.floor( $mol_storage.free() / 1024 / 1024 ), // MB
				Port_masters: yard.masters().length,
				Port_slaves: yard.slaves.size,
				Land_alive: lands_alive.length,
				Land_ghost: lands_alive.length - lands_persist.length,
				Errors: 0,
			}
			
			for( const [ name, val ] of Object.entries( integrals ) ) this.range( name ).tick_integral( val )
			for( const [ name, val ] of Object.entries( instants ) ) this.range( name ).tick_instant( val )
			
			this.ranges( this.ranges_draft() )
			
		}
		
	}
	
}
