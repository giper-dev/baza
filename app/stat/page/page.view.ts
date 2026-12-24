namespace $.$$ {
	export class $giper_baza_app_stat_page extends $.$giper_baza_app_stat_page {
		
		@ $mol_mem
		stat() {
			return this.home()?.stat() ?? null
		}
		
		@ $mol_mem
		uptime() {
			
			const stat = this.stat()
			if( !stat ) return '🔴'
			
			if( ( stat.freshness() ?? Number.POSITIVE_INFINITY ) < 5 ) {
				
				const uptime = this.stat()?.uptime().toString( '#Y #D hh:mm:ss' )
				return `🟢 ${uptime}`
				
			} else {
				
				const last = stat.last_change()
				if( !last ) return '🔴'
				
				const range = new $mol_time_interval({
					start: last,
					end: new $mol_time_moment,
				})
				
				const downtime = range.duration.normal.toString( '#Y #D hh:mm:ss' )
				return `🔴 ${downtime}`
				
			}
			
		}
		
		@ $mol_mem_key
		series( name: string ) {
			return this.stat()?.Ranges( name ).series() ?? []
		}
		
	}
}
