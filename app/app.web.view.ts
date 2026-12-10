namespace $.$$ {
	export class $giper_baza_app extends $.$giper_baza_app {
		
		@ $mol_mem
		auto() {
			this.$.$giper_baza_glob.home()
			return []
		}
		
		info_page( next?: string ) {
			return this.$.$mol_state_arg.value( 'page', next ) ?? super.info_page()
		}
		
	}
}
